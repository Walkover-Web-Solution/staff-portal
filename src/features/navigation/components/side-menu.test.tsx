import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PLANNED } from "@/constants/planned";
import { QUERY_KEYS } from "@/constants/query-keys";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import { SideMenu, SideMenuButton } from "./side-menu";

const { get, put, push, path } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  push: vi.fn(),
  path: { current: "/petty-cash" },
}));
vi.mock("@/lib/api", () => ({ apiClient: { get, put } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => path.current,
}));

const user = { uniqueName: "asha", name: "Asha", email: "asha@example.com" };
const acme = { uniqueName: "co", name: "Acme", branchCount: 2 };
const beta = { uniqueName: "beta", name: "Beta Foods", branchCount: 1 };
const indore = { uniqueName: "ind", name: "Indore" };
const bhopal = { uniqueName: "bho", name: "Bhopal" };

function show(menu = <SideMenu />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(QUERY_KEYS.session, { user, company: acme, branch: indore });
  render(<QueryClientProvider client={client}>{menu}</QueryClientProvider>);
  return userEvent.setup();
}

afterEach(cleanup);
beforeEach(() => {
  window.localStorage.clear();
  path.current = ROUTES.pettyCash;
  for (const mock of [get, put, push]) mock.mockReset();
  get.mockImplementation(async (url: string) =>
    url.startsWith("/api/branches") ? [indore, bhopal] : [acme, beta],
  );
  put.mockImplementation(async (url: string) =>
    url.startsWith("/api/branches")
      ? { user, company: acme, branch: bhopal }
      : { user, company: beta },
  );
});

describe("SideMenu", () => {
  it("always shows the company and branch, and marks the open page", () => {
    show();
    expect(screen.getByTestId(TEST_IDS.sideCompany)).toHaveTextContent("Acme");
    expect(screen.getByText("Indore")).toBeInTheDocument();
    expect(screen.getByTestId(TEST_IDS.sideList)).toHaveAttribute("aria-current", "page");
    expect(screen.getByTestId(TEST_IDS.raiseClaim)).not.toHaveAttribute("aria-current");
  });

  it("marks the form while something is being raised", () => {
    path.current = ROUTES.newClaim("income");
    show();
    expect(screen.getByTestId(TEST_IDS.raiseClaim)).toHaveAttribute("aria-current", "page");
    expect(screen.getByTestId(TEST_IDS.sideList)).not.toHaveAttribute("aria-current");
  });

  it("switches company in place, asks for nothing until opened, and closes after", async () => {
    const person = show();
    expect(get).not.toHaveBeenCalled();
    await person.click(screen.getByTestId(TEST_IDS.switchCompany));
    await person.click(await screen.findByRole("button", { name: "Beta Foods" }));
    await waitFor(() =>
      expect(screen.getByTestId(TEST_IDS.sideCompany)).toHaveTextContent("Beta Foods"),
    );
    expect(put).toHaveBeenCalledWith("/api/companies/selected", { uniqueName: "beta" });
    expect(push).toHaveBeenCalledWith(ROUTES.pettyCash);
    expect(screen.getByTestId(TEST_IDS.switchCompany)).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId(TEST_IDS.switchOption)).not.toBeInTheDocument();
  });

  it("lists companies A to Z, whatever order Giddh sends", async () => {
    get.mockResolvedValue([beta, { uniqueName: "z", name: "zeta", branchCount: 1 }, acme]);
    const person = show();
    await person.click(screen.getByTestId(TEST_IDS.switchCompany));
    const list = await screen.findByRole("list", { name: messages.sideMenu.companies });
    expect(
      within(list)
        .getAllByRole("button")
        .map((item) => item.textContent),
    ).toEqual(["Acme", "Beta Foods", "zeta"]);
  });

  it("covers the menu while open, and gives the keyboard back when closed", async () => {
    const person = show();
    await person.click(screen.getByTestId(TEST_IDS.switchCompany));
    expect(screen.getByTestId(TEST_IDS.switchClose)).toHaveFocus();
    expect(screen.getByTestId(TEST_IDS.sideList).closest("[inert]")).not.toBeNull();
    await person.keyboard("{Escape}");
    expect(screen.queryByTestId(TEST_IDS.switchPanel)).not.toBeInTheDocument();
    expect(screen.getByTestId(TEST_IDS.switchCompany)).toHaveFocus();
  });

  it("switches branch from the same list", async () => {
    const person = show();
    await person.click(screen.getByTestId(TEST_IDS.switchCompany));
    await person.click(await screen.findByRole("button", { name: "Bhopal" }));
    await waitFor(() => expect(screen.getByText("Bhopal")).toBeInTheDocument());
    expect(put).toHaveBeenCalledWith("/api/branches/selected", { uniqueName: "bho" });
  });

  it("opens the claim that was started, and marks what does not work yet", () => {
    window.localStorage.setItem(
      "sp:user:draft:co:ind:income",
      JSON.stringify({ date: "", paymentMode: "", description: "Rent", items: [], receipts: [] }),
    );
    show();
    const link = screen.getByTestId(TEST_IDS.raiseClaim);
    expect(link).toHaveAttribute("href", ROUTES.newClaim("income"));
    expect(link).toHaveTextContent(messages.sideMenu.draft);
    expect(link).not.toHaveTextContent(messages.plannedPage.soon);
    for (const feature of Object.values(PLANNED)) {
      const planned = screen.getByTestId(TEST_IDS.plannedLink(feature));
      expect(planned).toHaveAttribute("href", ROUTES.planned(feature));
      expect(planned).toHaveTextContent(messages.plannedPage.soon);
    }
  });

  it("opens from the header in a narrow window and closes once a company is chosen", async () => {
    const person = show(<SideMenuButton />);
    await person.click(screen.getByTestId(TEST_IDS.sideMenuButton));
    await person.click(await screen.findByTestId(TEST_IDS.switchCompany));
    await person.click(await screen.findByRole("button", { name: "Beta Foods" }));
    await waitFor(() => expect(screen.queryByTestId(TEST_IDS.sideMenu)).not.toBeInTheDocument());
  });
});
