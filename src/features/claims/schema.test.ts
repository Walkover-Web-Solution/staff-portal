import { describe, expect, it } from "vitest";

import { claimsQuerySchema, parseClaimsPage } from "./schema";

const entry = {
  uniqueName: "c1",
  status: "rejected",
  entryType: "sales",
  amount: 1,
  currencySymbol: "₹",
  entryDate: "19-12-2026",
  description: null,
  statusMessage: "No receipt",
  particularAccount: { uniqueName: "expense", name: "expense" },
};

describe("parseClaimsPage", () => {
  it("flattens the date groups and maps Giddh's values to ours", () => {
    const page = parseClaimsPage({
      page: 1,
      totalPages: 2,
      results: [
        { entryDate: "19-12-2026", entries: [entry] },
        { entries: [{ ...entry, uniqueName: "c2" }] },
      ],
    });
    expect(page.claims.map((claim) => claim.uniqueName)).toEqual(["c1", "c2"]);
    expect(page.claims[0]).toMatchObject({
      status: "rejected",
      type: "income",
      date: "19-12-2026",
      accountName: "expense",
      description: "",
      statusMessage: "No receipt",
    });
  });

  it("keeps rows with values it does not know, without inventing a status", () => {
    const results = [{ entries: [{ ...entry, status: "on-hold", entryType: "deposit" }] }];
    expect(parseClaimsPage({ page: 1, totalPages: 1, results }).claims[0]).toMatchObject({
      status: null,
      type: null,
    });
  });

  it("reads an empty report", () => {
    expect(parseClaimsPage({ page: 1, totalPages: 0, results: [] }).claims).toEqual([]);
  });
});

describe("claimsQuerySchema", () => {
  it("rejects bad dates and pages", () => {
    const query = { company: "co", from: "01-12-2026", to: "23-12-2026", page: "1" };
    expect(claimsQuerySchema.parse(query)).toMatchObject({ page: 1, branch: "" });
    expect(claimsQuerySchema.safeParse({ ...query, from: "2026-12-01" }).success).toBe(false);
    expect(claimsQuerySchema.safeParse({ ...query, page: "0" }).success).toBe(false);
  });
});
