import { describe, expect, it } from "vitest";

import { parseClaimRecord } from "./record";

describe("parseClaimRecord", () => {
  it("reads the lines, the payment account and the last change", () => {
    // Shape from the Giddh API docs, Ledger › Get Cash Entry For Admin By Unique Name.
    const body = {
      description: "Taxi",
      transactions: [
        { amount: 50, particular: { name: "Travel", uniqueName: "travel" } },
        { amount: 5, particular: null },
      ],
      particular: { name: "Cash", uniqueName: "cash" },
      pettyCashEntryStatus: {
        status: "approved",
        updatedAt: "20-11-2026 12:15:21",
        updatedBy: { name: "Owner", uniqueName: "o@example.com" },
      },
    };
    expect(parseClaimRecord(body)).toEqual({
      items: [{ uniqueName: "travel", name: "Travel", amount: 50 }],
      paymentMode: "cash",
      description: "Taxi",
      lastChange: { status: "approved", by: "Owner", at: "20-11-2026 12:15:21" },
    });
  });

  it("claims nothing Giddh does not say", () => {
    expect(parseClaimRecord({ pettyCashEntryStatus: { status: "on-hold" } })).toEqual({
      items: [],
      paymentMode: "",
      description: "",
      lastChange: null,
    });
  });
});
