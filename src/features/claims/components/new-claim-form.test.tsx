import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QUERY_KEYS } from "@/constants/query-keys";
import { TEST_IDS } from "@/constants/test-ids";
import { toInputDate } from "@/lib/formatters/date";
import { messages } from "@/messages";

import { outbox, syncOutbox } from "../outbox";
import { NewClaimScreen } from "./new-claim-form";

const { get, post, push } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), push: vi.fn() }));
vi.mock("@/lib/api", () => ({ apiClient: { get, post } }));
vi.mock("@/lib/storage/idb", async () => ({ idb: (await import("@/test/memory-idb")).memoryIdb }));
// What is saved on the device has been read; these tests start from a known list.
vi.mock("@/lib/api/use-queries-restored", () => ({ useQueriesRestored: () => true }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const text = messages.newClaim;

const rejected = {
  uniqueName: "c9",
  status: "rejected",
  type: "expense",
  amount: 1240,
  currencySymbol: "₹",
  date: "19-12-2026",
  accountName: "Courier charges",
  description: "Parcel to client",
  statusMessage: "Bill not attached",
  receipts: ["old-file"],
  createdBy: "Asha",
};

/** What Giddh says about one claim, and which claims are dated around the one being written. */
let record: unknown = null;
let near: unknown[] = [];

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // The list this person came from, as the home page leaves it in memory.
  client.setQueryData(QUERY_KEYS.claims({ company: "co", branch: "", from: "", to: "" }), {
    pages: [{ page: 1, totalPages: 1, claims: [rejected] }],
    pageParams: [1],
  });
  render(
    <QueryClientProvider client={client}>
      <NewClaimScreen type="expense" />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

afterEach(cleanup);
beforeEach(() => {
  record = null;
  near = [];
  // Filters and drafts are remembered on the device; every test starts clean.
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  for (const mock of [get, post, push]) mock.mockReset();
  get.mockImplementation(async (url: string) => {
    if (url.startsWith("/api/auth/session")) {
      return {
        user: { uniqueName: "asha", name: "Asha", email: "asha@example.com" },
        company: { uniqueName: "co", name: "Acme", branchCount: 1 },
      };
    }
    if (url.startsWith("/api/payment-modes")) return [{ uniqueName: "cash", name: "Cash" }];
    if (url.startsWith("/api/accounts")) {
      return [
        { uniqueName: "travel", name: "Travel" },
        { uniqueName: "food", name: "Food" },
      ];
    }
    if (url.startsWith("/api/claims/c9")) return record;
    if (url.startsWith("/api/claims?")) return { page: 1, totalPages: 1, claims: near };
    throw new Error(`unexpected ${url}`);
  });
  post.mockResolvedValue(undefined);
});

const addNote = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByTestId(TEST_IDS.claimAddNote));

async function addAccounts(user: ReturnType<typeof userEvent.setup>, ...names: string[]) {
  await user.click(screen.getByTestId(TEST_IDS.claimAddAccounts));
  const picker = await screen.findByTestId(TEST_IDS.accountPicker);
  for (const name of names) await user.click(await within(picker).findByLabelText(name));
  await user.click(within(picker).getByTestId(TEST_IDS.accountPickerDone));
}

describe("NewClaimScreen", () => {
  it("says what is missing and does not save", async () => {
    const user = show();
    await user.click(await screen.findByTestId(TEST_IDS.claimSave));
    expect(await screen.findByText(text.paymentModeRequired)).toBeInTheDocument();
    expect(screen.getByText(text.itemsRequired)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("asks for an amount on every account", async () => {
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    await user.selectOptions(screen.getByTestId(TEST_IDS.claimPaymentMode), "cash");
    await addAccounts(user, "Travel", "Food");
    await user.type(screen.getByLabelText("Amount for Travel"), "100");
    await user.click(screen.getByTestId(TEST_IDS.claimSave));
    expect(await screen.findByText(text.amountRequired)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("gives every field you type in a placeholder", async () => {
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    await addNote(user);
    await addAccounts(user, "Travel");
    await user.click(screen.getByTestId(TEST_IDS.claimAddAccounts));
    await screen.findByTestId(TEST_IDS.accountPicker);

    // Dates, files and tick boxes have no placeholder in a browser.
    const noPlaceholder = ["date", "file", "checkbox", "radio", "hidden"];
    const typed = [
      ...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea"),
    ].filter((field) => !noPlaceholder.includes(field.type));
    expect(typed.map((field) => field.placeholder)).toEqual(
      expect.arrayContaining([
        text.descriptionHint,
        text.amountPlaceholder,
        messages.accountPicker.searchPlaceholder,
      ]),
    );
    for (const field of typed) {
      expect(field.placeholder, field.getAttribute("data-testid") ?? field.type).not.toBe("");
    }
    // A choice starts on a line that says what to do.
    const firstChoice = screen.getByTestId(TEST_IDS.claimPaymentMode).querySelector("option");
    expect(firstChoice).toHaveTextContent(text.paymentModePlaceholder);
  });

  it("searches accounts, totals the amounts and saves the claim", async () => {
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    await user.selectOptions(screen.getByTestId(TEST_IDS.claimPaymentMode), "cash");
    await addNote(user);
    await user.type(screen.getByTestId(TEST_IDS.claimDescription), "Client visit");

    await user.click(screen.getByTestId(TEST_IDS.claimAddAccounts));
    const picker = await screen.findByTestId(TEST_IDS.accountPicker);
    await user.type(within(picker).getByTestId(TEST_IDS.accountSearch), "tra");
    expect(within(picker).queryByLabelText("Food")).not.toBeInTheDocument();
    await user.click(await within(picker).findByLabelText("Travel"));
    await user.clear(within(picker).getByTestId(TEST_IDS.accountSearch));
    await user.click(within(picker).getByLabelText("Food"));
    await user.click(within(picker).getByTestId(TEST_IDS.accountPickerDone));

    await user.type(screen.getByLabelText("Amount for Travel"), "350.5");
    await user.type(screen.getByLabelText("Amount for Food"), "100");
    expect(screen.getByTestId(TEST_IDS.claimTotal)).toHaveTextContent("450.50");

    await user.click(screen.getByTestId(TEST_IDS.claimSave));
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith("/api/claims", {
      company: "co",
      branch: "",
      type: "expense",
      date: toInputDate(new Date()),
      paymentMode: { uniqueName: "cash", name: "Cash" },
      description: "Client visit",
      items: [
        { uniqueName: "travel", name: "Travel", amount: 350.5 },
        { uniqueName: "food", name: "Food", amount: 100 },
      ],
      receipts: [],
    });
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/petty-cash"));
  });

  it("fills in the lines of the claim it repeats, dated today", async () => {
    record = {
      items: [{ uniqueName: "travel", name: "Travel", amount: 75 }],
      paymentMode: "cash",
      description: "Parcel to client",
      lastChange: null,
    };
    window.history.replaceState(null, "", "/?copy=c9");
    show();
    expect(await screen.findByLabelText("Amount for Travel")).toHaveValue(75);
    expect(screen.getByTestId(TEST_IDS.claimPaymentMode)).toHaveValue("cash");
    expect(screen.getByTestId(TEST_IDS.claimDescription)).toHaveValue("Parcel to client");
    expect(screen.getByTestId(TEST_IDS.claimDate)).toHaveValue(toInputDate(new Date()));
    expect(screen.queryByTestId(TEST_IDS.correctionNotice)).not.toBeInTheDocument();
  });

  it("points out the same amount already sent, and still lets it go", async () => {
    near = [{ ...rejected, uniqueName: "c5", status: "pending", amount: 80 }];
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    await user.selectOptions(screen.getByTestId(TEST_IDS.claimPaymentMode), "cash");
    await addAccounts(user, "Travel");
    await user.type(screen.getByLabelText("Amount for Travel"), "8");
    expect(screen.queryByTestId(TEST_IDS.similarNotice)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Amount for Travel"), "0");
    expect(await screen.findByTestId(TEST_IDS.similarNotice)).toHaveTextContent("Courier charges");
    await user.click(screen.getByTestId(TEST_IDS.claimSave));
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  });

  it("uploads a receipt and sends its id with the claim", async () => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
    post.mockImplementation(async (url: string) =>
      url.startsWith("/api/receipts") ? { uniqueName: "file-1" } : undefined,
    );
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    const photo = new File([new Uint8Array([0xff, 0xd8, 0xff])], "bill.jpg", {
      type: "image/jpeg",
    });
    await user.upload(screen.getByTestId(TEST_IDS.claimReceiptInput), photo);
    expect(await screen.findByTestId(TEST_IDS.claimReceipt)).toBeInTheDocument();
    const [url, body] = post.mock.calls[0] as [string, FormData];
    expect(url).toBe("/api/receipts?company=co&branch=");
    expect((body.get("file") as File).name).toBe("bill.jpg");

    await user.selectOptions(screen.getByTestId(TEST_IDS.claimPaymentMode), "cash");
    await addAccounts(user, "Travel");
    await user.type(screen.getByLabelText("Amount for Travel"), "20");
    await user.click(screen.getByTestId(TEST_IDS.claimSave));
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(post.mock.calls[1]?.[1]).toMatchObject({ receipts: ["file-1"] });
  });

  it("brings back a claim that was started, and the mode of payment used last", async () => {
    let user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    await user.selectOptions(screen.getByTestId(TEST_IDS.claimPaymentMode), "cash");
    await addNote(user);
    await user.type(screen.getByTestId(TEST_IDS.claimDescription), "Taxi to client");
    await addAccounts(user, "Travel");
    await user.type(screen.getByLabelText("Amount for Travel"), "80");

    // The tab is closed and opened again.
    cleanup();
    user = show();
    expect(await screen.findByTestId(TEST_IDS.draftNotice)).toBeInTheDocument();
    expect(screen.getByTestId(TEST_IDS.claimDescription)).toHaveValue("Taxi to client");
    expect(screen.getByLabelText("Amount for Travel")).toHaveValue(80);
    expect(screen.getByTestId(TEST_IDS.claimPaymentMode)).toHaveValue("cash");

    // Saved: the next claim starts empty, with the same mode of payment offered.
    await user.click(screen.getByTestId(TEST_IDS.claimSave));
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    cleanup();
    show();
    await screen.findByTestId(TEST_IDS.claimSave);
    expect(screen.queryByTestId(TEST_IDS.draftNotice)).not.toBeInTheDocument();
    expect(screen.queryByTestId(TEST_IDS.claimDescription)).not.toBeInTheDocument();
    expect(screen.getByTestId(TEST_IDS.claimPaymentMode)).toHaveValue("cash");
  });

  it("keeps a claim written offline on the device and uploads it later", async () => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
    await outbox.clear();
    post.mockImplementation(async (url: string) =>
      url.startsWith("/api/receipts") ? { uniqueName: "file-9" } : undefined,
    );
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    const setOnline = (value: boolean) =>
      Object.defineProperty(navigator, "onLine", { configurable: true, value });
    setOnline(false);
    try {
      const photo = new File([new Uint8Array([0xff, 0xd8, 0xff])], "bill.jpg", {
        type: "image/jpeg",
      });
      await user.upload(screen.getByTestId(TEST_IDS.claimReceiptInput), photo);
      expect(await screen.findByTestId(TEST_IDS.claimReceipt)).toHaveAttribute(
        "data-state",
        "waiting",
      );
      await user.selectOptions(screen.getByTestId(TEST_IDS.claimPaymentMode), "cash");
      await addAccounts(user, "Travel");
      await user.type(screen.getByLabelText("Amount for Travel"), "45");
      await user.click(screen.getByTestId(TEST_IDS.claimSave));

      await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/petty-cash"));
      expect(post).not.toHaveBeenCalled();
      expect(outbox.list()).toMatchObject([
        { owner: "asha", company: "co", state: "waiting", receipts: [{ name: "bill.jpg" }] },
      ]);
    } finally {
      setOnline(true);
    }

    expect(await syncOutbox("asha", { company: "co", branch: "" })).toBe(1);
    expect(post.mock.calls.map(([url]) => url as string)).toEqual([
      "/api/receipts?company=co&branch=",
      "/api/claims",
    ]);
    expect(post.mock.calls[1]?.[1]).toMatchObject({ receipts: ["file-9"] });
    expect(outbox.list()).toEqual([]);
  });

  it("refuses a file that is not a photo", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <NewClaimScreen type="expense" />
      </QueryClientProvider>,
    );
    await screen.findByTestId(TEST_IDS.claimSave);
    const pdf = new File(["%PDF"], "bill.pdf", { type: "application/pdf" });
    await user.upload(screen.getByTestId(TEST_IDS.claimReceiptInput), pdf);
    expect(screen.queryByTestId(TEST_IDS.claimReceipt)).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("keeps the note folded until it is wanted, then puts the cursor in it", async () => {
    const user = show();
    await screen.findByTestId(TEST_IDS.claimSave);
    expect(screen.queryByTestId(TEST_IDS.claimDescription)).not.toBeInTheDocument();
    await addNote(user);
    await vi.waitFor(() => expect(screen.getByTestId(TEST_IDS.claimDescription)).toHaveFocus());
  });

  it("starts a correction with the reason, the date and the note, but never guesses the lines", async () => {
    window.localStorage.setItem(
      "sp:user:draft:co::expense",
      JSON.stringify({
        date: "2026-12-01",
        paymentMode: "cash",
        description: "Another claim",
        items: [],
        receipts: [],
      }),
    );
    window.history.replaceState(null, "", "/?correct=c9");
    show();
    const notice = await screen.findByTestId(TEST_IDS.correctionNotice);
    expect(notice).toHaveTextContent("Bill not attached");
    expect(notice).toHaveTextContent("Before: Courier charges, ₹1,240.00.");
    expect(screen.getByTestId(TEST_IDS.claimDate)).toHaveValue("2026-12-19");
    expect(screen.getByTestId(TEST_IDS.claimDescription)).toHaveValue("Parcel to client");
    expect(screen.queryByTestId(TEST_IDS.claimItem)).not.toBeInTheDocument();
    expect(screen.queryByTestId(TEST_IDS.claimReceipt)).not.toBeInTheDocument();
    // The claim that was already started is still there, untouched.
    expect(window.localStorage.getItem("sp:user:draft:co::expense")).toContain("Another claim");
  });

  it("asks to open the list when the claim to correct is not known", async () => {
    window.history.replaceState(null, "", "/?correct=missing");
    show();
    expect(await screen.findByText(messages.claimDetails.notLoadedTitle)).toBeInTheDocument();
    expect(screen.queryByTestId(TEST_IDS.claimForm)).not.toBeInTheDocument();
  });
});
