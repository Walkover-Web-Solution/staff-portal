import { describe, expect, it } from "vitest";

import { messages } from "@/messages";

import {
  claimFormSchema,
  createClaimSchema,
  parseLineItemAccounts,
  parsePaymentModes,
  parseUploadedReceipt,
  toGiddhClaimBody,
} from "./create-schema";
import { claimEntry } from "./entries";
import { spendingByStatus } from "./components/spending-chart";
import type { Claim } from "./schema";

const form = {
  date: "2026-12-15",
  paymentMode: "cash",
  description: "  Taxi for client visit ",
  items: [{ uniqueName: "travel", name: "Travel", amount: 350 }],
};
const input = {
  ...form,
  company: "acme",
  branch: "",
  type: "expense",
  paymentMode: { uniqueName: "cash", name: "Cash" },
  receipts: ["file-1", "file-2"],
};

const messagesOf = (value: unknown) =>
  claimFormSchema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

describe("account lists", () => {
  it("reads payment modes and falls back to the id when a name is missing", () => {
    const body = { results: [{ uniqueName: "cash", name: "Cash" }, { uniqueName: "hdfc" }] };
    expect(parsePaymentModes(body)).toEqual([
      { uniqueName: "cash", name: "Cash" },
      { uniqueName: "hdfc", name: "hdfc" },
    ]);
    expect(parsePaymentModes({ results: null })).toEqual([]);
  });

  it("offers only accounts for line items, never groups", () => {
    const body = {
      results: [
        { type: "ACCOUNT", uniqueName: "travel", name: "Travel" },
        { type: "GROUP", uniqueName: "indirectexpenses", name: "Indirect Expenses" },
      ],
    };
    expect(parseLineItemAccounts(body)).toEqual([{ uniqueName: "travel", name: "Travel" }]);
  });

  it("keeps only the id of an uploaded receipt", () => {
    const body = { uniqueName: "file-1", name: "a.png", uploadedFile: "AAAA" };
    expect(parseUploadedReceipt(body)).toEqual({ uniqueName: "file-1" });
  });
});

describe("claim form", () => {
  it("accepts a complete claim", () => {
    expect(claimFormSchema.safeParse(form).success).toBe(true);
  });

  it("applies the mobile app's three checks", () => {
    const text = messages.newClaim;
    expect(messagesOf({ ...form, paymentMode: "" })).toEqual([text.paymentModeRequired]);
    expect(messagesOf({ ...form, items: [] })).toEqual([text.itemsRequired]);
    for (const amount of [0, -5, Number.NaN]) {
      const items = [{ ...form.items[0], amount }];
      expect(messagesOf({ ...form, items })).toEqual([text.amountRequired]);
    }
  });

  it("needs a real date", () => {
    expect(messagesOf({ ...form, date: "" })).toEqual([messages.newClaim.dateInvalid]);
    expect(messagesOf({ ...form, date: "2026-02-30" })).toEqual([messages.newClaim.dateInvalid]);
  });
});

describe("create claim request", () => {
  it("builds the body the mobile app sends", () => {
    expect(toGiddhClaimBody(createClaimSchema.parse(input))).toEqual({
      description: "Taxi for client visit",
      transactions: [{ amount: 350, particular: "travel", name: "Travel" }],
      attachedFileUniqueNames: ["file-1", "file-2"],
      entryType: "Expense",
      entryDate: "15-12-2026",
      chequeNumber: "",
      baseAccount: { name: "Cash", uniqueName: "cash" },
    });
  });

  it("sends income as Sales", () => {
    const body = claimEntry("income").toApiBody(
      createClaimSchema.parse({ ...input, type: "income" }),
    );
    expect(body.entryType).toBe("Sales");
  });

  it("refuses more receipts than allowed, an unknown type or no company", () => {
    const receipts = ["1", "2", "3", "4", "5", "6"];
    expect(createClaimSchema.safeParse({ ...input, receipts }).success).toBe(false);
    expect(createClaimSchema.safeParse({ ...input, type: "deposit" }).success).toBe(false);
    expect(createClaimSchema.safeParse({ ...input, company: "" }).success).toBe(false);
  });
});

describe("spendingByStatus", () => {
  const claim = (type: Claim["type"], status: Claim["status"], amount: number) =>
    ({ type, status, amount }) as Claim;

  it("adds up expenses by status and leaves income out", () => {
    const claims = [
      claim("expense", "approved", 100),
      claim("expense", "approved", 50),
      claim("expense", "pending", 25),
      claim("income", "approved", 999),
      claim("expense", null, 10),
    ];
    expect(spendingByStatus(claims)).toEqual({
      amounts: { approved: 150, pending: 25, rejected: 0 },
      total: 175,
    });
  });
});
