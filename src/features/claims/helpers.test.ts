import { describe, expect, it } from "vitest";

import { daysSince } from "@/lib/formatters/date";

import { claimsToCsv } from "./export";
import type { Claim } from "./schema";
import { findSimilar, similarRange } from "./similar";
import { changedSince } from "./updates";

const claim = (changes: Partial<Claim> = {}): Claim => ({
  uniqueName: "a",
  status: "pending",
  type: "expense",
  amount: 100.1,
  currencySymbol: "₹",
  date: "01-12-2026",
  accountName: "Travel",
  description: "",
  statusMessage: "",
  receipts: [],
  createdBy: "Asha",
  ...changes,
});

describe("findSimilar", () => {
  const written = { type: "expense", total: 100.1 } as const;
  it("finds the same type and total", () => {
    expect(
      findSimilar([claim({ amount: 5 }), claim({ uniqueName: "b" })], written)?.uniqueName,
    ).toBe("b");
  });
  it.each([
    ["rejected", claim({ status: "rejected" }), written],
    ["of another type", claim({ type: "income" }), written],
    ["being corrected", claim(), { ...written, replaces: "a" }],
    ["empty", claim({ amount: 0 }), { ...written, total: 0 }],
  ])("ignores one that is %s", (_, one, form) => expect(findSimilar([one], form)).toBeNull());
  it("looks a week each way, across months", () => {
    expect(similarRange("03-12-2026")).toEqual({ from: "26-11-2026", to: "10-12-2026" });
    expect(similarRange("")).toBeNull();
  });
});

describe("changedSince", () => {
  it("names only claims seen before with another status", () => {
    const list = [
      claim({ status: "approved" }),
      claim({ uniqueName: "new" }),
      claim({ uniqueName: "same" }),
    ];
    const seen = { a: "pending", same: "pending" } as const;
    expect(changedSince(seen, list).map((item) => item.uniqueName)).toEqual(["a"]);
    expect(changedSince(null, list)).toEqual([]);
  });
});

describe("claimsToCsv", () => {
  it("quotes text, keeps amounts as numbers and never lets a cell run as a formula", () => {
    const [head, row] = claimsToCsv([
      claim({ accountName: '=HYPERLINK("x")', description: 'He said "ok", twice' }),
    ]).split("\r\n");
    expect(head).toContain('"Request","Type","Note"');
    expect(row).toBe(
      '"\'=HYPERLINK(""x"")","Expense","He said ""ok"", twice","Asha","01-12-2026",100.1,"₹","Waiting for approval","",0,"a"',
    );
  });
});

it("counts whole days", () => {
  expect(daysSince(new Date(2026, 10, 30), new Date(2026, 11, 2, 23))).toBe(2);
});
