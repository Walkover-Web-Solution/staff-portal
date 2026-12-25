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

  it("reads an approved claim, whose receipt list Giddh sends as [null]", () => {
    // Shape seen live on 2026-12-25, right after approval in the Giddh panel.
    const approved = {
      ...entry,
      status: "approved",
      entryType: "expense",
      fileNames: [null],
      statusMessage: null,
      baseAccount: { name: "Others", parentGroups: [] },
      baseAccountCategory: null,
      createdBy: { name: "Test User", uniqueName: "test@example.com" },
    };
    const results = [{ entries: [approved, { ...entry, fileNames: ["f1", null, "f2"] }] }];
    const { claims } = parseClaimsPage({ page: 1, totalPages: 1, results });
    expect(claims[0]).toMatchObject({ status: "approved", receipts: [], createdBy: "Test User" });
    expect(claims[1]?.receipts).toEqual(["f1", "f2"]);
  });

  it("leaves out a row it cannot read and keeps the rest", () => {
    const skipped: unknown[] = [];
    const results = [
      {
        entries: [
          { ...entry, amount: "a lot" },
          { ...entry, uniqueName: "ok" },
        ],
      },
    ];
    const page = parseClaimsPage({ page: 1, totalPages: 1, results }, (error) =>
      skipped.push(error),
    );
    expect(page.claims.map((claim) => claim.uniqueName)).toEqual(["ok"]);
    expect(skipped).toHaveLength(1);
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
