import { z } from "zod";

/** Giddh `users/{u}/v2/companies` rows. Only the fields we use (discovery C1). */
export const giddhCompaniesSchema = z.array(
  z.object({
    uniqueName: z.string().min(1),
    name: z.string(),
    branchCount: z.number().int().nonnegative().nullish(),
  }),
);

/** Giddh `company/{c}/branch` rows (discovery C2). The app shows `alias`. */
export const giddhBranchesSchema = z.array(
  z.object({
    uniqueName: z.string().min(1),
    name: z.string().nullish(),
    alias: z.string().nullish(),
  }),
);

export type Company = { uniqueName: string; name: string; branchCount: number };
export type Branch = { uniqueName: string; name: string };

export function parseCompanies(body: unknown): Company[] {
  return giddhCompaniesSchema.parse(body ?? []).map(({ uniqueName, name, branchCount }) => ({
    uniqueName,
    name,
    branchCount: branchCount ?? 0,
  }));
}

/** A to Z whatever the case, and "Plan 2" before "Plan 10". Giddh's own order means nothing to a person. */
export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: "base", numeric: true }),
  );
}

export function parseBranches(body: unknown): Branch[] {
  return giddhBranchesSchema
    .parse(body ?? [])
    .map(({ uniqueName, name, alias }) => ({ uniqueName, name: alias || name || uniqueName }));
}

/** Body of both "select" routes. */
export const selectionSchema = z.object({ uniqueName: z.string().min(1) });

/** A branch must be picked only when the company has more than one (mobile parity). */
export function needsBranch(company: Pick<Company, "branchCount">): boolean {
  return company.branchCount > 1;
}
