import { describe, expect, it } from "vitest";

import { nextSort } from "@/constants/claims";

import { searchClaims, sortClaims } from "./refine";
import type { Claim } from "./schema";

const claim = (changes: Partial<Claim>): Claim => ({
  uniqueName: "",
  status: "pending",
  type: "expense",
  amount: 0,
  currencySymbol: "₹",
  date: "01-12-2026",
  accountName: "",
  description: "",
  statusMessage: "",
  receipts: [],
  createdBy: "",
  ...changes,
});
const claims = [
  claim({
    uniqueName: "a",
    accountName: "travel",
    amount: 900,
    date: "02-12-2026",
    createdBy: "Ravi",
  }),
  claim({
    uniqueName: "b",
    accountName: "Courier",
    amount: 12500,
    date: "30-11-2026",
    createdBy: "Asha",
    status: "rejected",
    statusMessage: "Bill missing",
  }),
  claim({
    uniqueName: "c",
    accountName: "Scrap",
    amount: 1000,
    type: "income",
    status: "approved",
  }),
];
const ids = (list: Claim[]) => list.map((item) => item.uniqueName).join("");

describe("searchClaims", () => {
  it.each([
    ["COUR", "b"],
    ["income", "c"],
    ["ravi", "a"],
    ["30-11-2026", "b"],
    ["12,500", "b"],
    ["approved", "c"],
    ["bill missing", "b"],
    ["asha travel", ""],
    ["  ", "abc"],
  ])("finds %s", (text, expected) => expect(ids(searchClaims(claims, text))).toBe(expected));
});

describe("sortClaims", () => {
  it.each([
    ["request-asc", "bca"],
    ["type-desc", "cab"],
    ["raisedBy-desc", "abc"],
    ["date-asc", "bca"],
    ["date-desc", "acb"],
    ["amount-desc", "bca"],
    ["status-asc", "cba"],
    [null, "abc"],
  ] as const)("orders by %s", (sort, expected) =>
    expect(ids(sortClaims(claims, sort))).toBe(expected),
  );

  it("turns round on the second press and lets go on the third", () => {
    expect(nextSort("amount", "date-asc")).toBe("amount-desc");
    expect(nextSort("amount", "amount-desc")).toBe("amount-asc");
    expect(nextSort("amount", "amount-asc")).toBeNull();
  });
});
