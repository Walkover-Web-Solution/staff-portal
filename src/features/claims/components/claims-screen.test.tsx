import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import { ClaimsScreen } from "./claims-screen";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api", () => ({ apiClient: { get } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const claim = (uniqueName: string, status: string) => ({
  uniqueName,
  status,
  type: "expense",
  amount: 1250,
  currencySymbol: "₹",
  date: "19-12-2026",
  accountName: `Account ${uniqueName}`,
  description: "",
  statusMessage: status === "rejected" ? "No receipt" : "",
  receipts: status === "pending" ? ["file-1"] : [],
  createdBy: "Asha",
});

const pages: Record<string, unknown> = {
  "1": { page: 1, totalPages: 2, claims: [claim("c1", "pending"), claim("c2", "rejected")] },
  "2": { page: 2, totalPages: 2, claims: [claim("c2", "rejected"), claim("c3", "approved")] },
};

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ClaimsScreen />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

afterEach(cleanup);
beforeEach(() => {
  // Filters and drafts are remembered on the device; every test starts clean.
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  get.mockReset();
  get.mockImplementation(async (url: string) => {
    if (url.startsWith("/api/auth/session")) {
      return {
        user: { uniqueName: "asha", name: "Asha", email: "asha@example.com" },
        company: { uniqueName: "co", name: "Acme", branchCount: 1 },
      };
    }
    return pages[new URL(url, "http://x").searchParams.get("page") ?? ""];
  });
});

describe("ClaimsScreen", () => {
  it("shows its claims and why one was rejected", async () => {
    show();
    expect(await screen.findAllByTestId(TEST_IDS.claimRow)).toHaveLength(2);
    expect(screen.getByText("Reason: No receipt")).toBeInTheDocument();
    expect(screen.getByText(messages.claims.oneReceipt)).toBeInTheDocument();
    expect(screen.getAllByTestId(TEST_IDS.claimLink)[0]).toHaveAttribute(
      "href",
      "/petty-cash/claim?id=c1",
    );
  });

  it("shows spending by status and says when more claims are not loaded yet", async () => {
    show();
    const chart = await screen.findByTestId(TEST_IDS.spendingChart);
    expect(await within(chart).findByText("₹2,500.00")).toBeInTheDocument();
    expect(within(chart).getAllByText("50%")).toHaveLength(2);
    expect(within(chart).getByText(messages.chart.loadedOnly)).toBeInTheDocument();
  });

  it("filters by status and loads more without repeating a claim", async () => {
    const user = show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    await user.click(screen.getByTestId(TEST_IDS.claimsFilter("approved")));
    expect(screen.getByText(messages.claims.emptyMoreHint)).toBeInTheDocument();
    await user.click(screen.getByTestId(TEST_IDS.claimsLoadMore));
    expect(
      within(await screen.findByTestId(TEST_IDS.claimsList)).getByText("Account c3"),
    ).toBeVisible();
    await user.click(screen.getByTestId(TEST_IDS.claimsFilter("all")));
    expect(screen.getAllByTestId(TEST_IDS.claimRow)).toHaveLength(3);
    expect(screen.queryByTestId(TEST_IDS.claimsLoadMore)).not.toBeInTheDocument();
  });

  it("keeps the chosen filters in the address and remembers them for next time", async () => {
    const user = show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    await user.click(screen.getByTestId(TEST_IDS.claimsFilter("rejected")));
    await user.selectOptions(screen.getByTestId(TEST_IDS.claimsPeriod), "lastMonth");
    await vi.waitFor(() =>
      expect(Object.fromEntries(new URLSearchParams(window.location.search))).toEqual({
        period: "lastMonth",
        status: "rejected",
      }),
    );

    // Coming back later with a plain address: the list opens as it was left.
    cleanup();
    window.history.replaceState(null, "", "/");
    show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    expect(screen.getByTestId(TEST_IDS.claimsFilter("rejected"))).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId(TEST_IDS.claimsPeriod)).toHaveValue("lastMonth");
  });

  it("opens with the filters named in the address, as after a reload", async () => {
    window.history.replaceState(null, "", "/?status=pending");
    show();
    expect(await screen.findAllByTestId(TEST_IDS.claimRow)).toHaveLength(1);
    expect(screen.getByTestId(TEST_IDS.claimsFilter("pending"))).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("moves between the status choices with the arrow keys", async () => {
    const user = show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    screen.getByTestId(TEST_IDS.claimsFilter("all")).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByTestId(TEST_IDS.claimsFilter("approved"))).toHaveFocus();
    await user.keyboard(" ");
    expect(screen.getByTestId(TEST_IDS.claimsFilter("approved"))).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("searches every column, in claims that were not loaded yet too", async () => {
    const user = show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    await user.type(screen.getByTestId(TEST_IDS.claimsSearch), "account C3");
    expect(await screen.findByText("Account c3")).toBeVisible();
    expect(screen.getAllByTestId(TEST_IDS.claimRow)).toHaveLength(1);
    expect(screen.getByTestId(TEST_IDS.claimsFilter("all"))).toHaveTextContent("All (1)");
    await user.type(screen.getByTestId(TEST_IDS.claimsSearch), "zzz");
    expect(screen.getByText(messages.claims.noMatchTitle)).toBeInTheDocument();
  });

  it("sorts by a heading, over the whole period, and turns round", async () => {
    const user = show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    const names = () =>
      screen.getAllByTestId(TEST_IDS.claimLink).map((row) => row.getAttribute("href")?.slice(-2));
    const heading = screen.getByTestId(TEST_IDS.claimsSort("request"));
    await user.click(heading);
    await vi.waitFor(() => expect(names()).toEqual(["c1", "c2", "c3"]));
    expect(heading).toHaveAttribute("aria-pressed", "true");
    await user.click(heading);
    expect(names()).toEqual(["c3", "c2", "c1"]);
    expect(window.location.search).toBe("?sort=request-desc");
  });

  it("says what was decided since the last visit, until it is marked as seen", async () => {
    show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    expect(screen.queryByTestId(TEST_IDS.updates)).not.toBeInTheDocument();

    cleanup();
    const before = get.getMockImplementation()!;
    get.mockImplementation(async (url: string) =>
      url.startsWith("/api/claims")
        ? { page: 1, totalPages: 1, claims: [claim("c1", "approved"), claim("c2", "rejected")] }
        : before(url),
    );
    const user = show();
    const updates = await screen.findByTestId(TEST_IDS.updates);
    expect(within(updates).getAllByRole("link")).toHaveLength(1);
    expect(updates).toHaveTextContent("Account c1, ₹1,250.00 Approved");
    await user.click(screen.getByTestId(TEST_IDS.updatesSeen));
    expect(screen.queryByTestId(TEST_IDS.updates)).not.toBeInTheDocument();
  });

  it("shows an error with a way to retry", async () => {
    const working = get.getMockImplementation()!;
    get.mockImplementation(async (url: string) => {
      if (url.startsWith("/api/claims")) throw new Error("Giddh is down");
      return working(url);
    });
    const user = show();
    expect(await screen.findByText("Giddh is down")).toBeInTheDocument();
    get.mockImplementation(working);
    await user.click(screen.getByTestId(TEST_IDS.errorRetry));
    expect(await screen.findAllByTestId(TEST_IDS.claimRow)).toHaveLength(2);
  });

  it("lets only a rejected claim be corrected", async () => {
    show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    const links = screen.getAllByTestId(TEST_IDS.claimCorrect);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/petty-cash/new/expense?correct=c2",
    ]);
  });

  it("counts each status only once every claim is loaded", async () => {
    const user = show();
    await screen.findAllByTestId(TEST_IDS.claimRow);
    const all = screen.getByTestId(TEST_IDS.claimsFilter("all"));
    expect(all).toHaveTextContent(/^All$/);
    await user.click(screen.getByTestId(TEST_IDS.claimsLoadMore));
    await vi.waitFor(() => expect(all).toHaveTextContent("All (3)"));
    expect(screen.getByTestId(TEST_IDS.claimsFilter("rejected"))).toHaveTextContent("(1)");
  });
});
