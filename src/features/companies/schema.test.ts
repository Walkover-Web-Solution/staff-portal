import { describe, expect, it } from "vitest";

import { needsBranch, parseBranches, parseCompanies } from "./schema";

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

  it("asks for a branch only when there is a choice", () => {
    expect(needsBranch({ branchCount: 1 })).toBe(false);
    expect(needsBranch({ branchCount: 2 })).toBe(true);
  });
});
