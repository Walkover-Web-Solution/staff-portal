import { describe, expect, it } from "vitest";

import { needsBranch, parseBranches, parseCompanies, sortByName } from "./schema";

describe("companies and branches", () => {
  it("keeps only what the app uses", () => {
    expect(parseCompanies([{ uniqueName: "a", name: "A", branchCount: 2, other: 1 }])).toEqual([
      { uniqueName: "a", name: "A", branchCount: 2 },
    ]);
    expect(parseCompanies(null)).toEqual([]);
  });

  it("shows a branch by its alias, then its name", () => {
    const branches = parseBranches([
      { uniqueName: "b1", name: "Branch 1", alias: "Indore" },
      { uniqueName: "b2", name: "Branch 2", alias: "" },
    ]);
    expect(branches.map((branch) => branch.name)).toEqual(["Indore", "Branch 2"]);
  });

  it("sorts names A to Z whatever the case, and numbers by size", () => {
    const items = ["sales tax", "Plan 10", "Acme", " beta", "Plan 2"].map((name) => ({ name }));
    expect(sortByName(items).map(({ name }) => name)).toEqual([
      "Acme",
      " beta",
      "Plan 2",
      "Plan 10",
      "sales tax",
    ]);
    expect(items[0]?.name).toBe("sales tax");
  });

  it("asks for a branch only when there is a choice", () => {
    expect(needsBranch({ branchCount: 1 })).toBe(false);
    expect(needsBranch({ branchCount: 2 })).toBe(true);
  });
});
