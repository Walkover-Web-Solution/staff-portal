import { z } from "zod";

import {
  CLAIM_STATUS,
  CLAIM_TYPE,
  CLAIM_TYPE_API,
  type ClaimStatus,
  type ClaimType,
} from "@/constants/claims";
import { isValidRange } from "@/lib/formatters/date-range";

/** `client-report` entry, as seen live (discovery §8). Only the fields the list shows. */
const giddhClaimSchema = z.object({
  uniqueName: z.string().min(1),
  status: z.string().nullish(),
  entryType: z.string().nullish(),
  amount: z.number(),
  currencySymbol: z.string().nullish(),
  entryDate: z.string(),
  description: z.string().nullish(),
  statusMessage: z.string().nullish(),
  particularAccount: z.object({ name: z.string().nullish() }).nullish(),
  /** After approval Giddh answers `[null]` here (seen live 2026-12-25), so entries can be null. */
  fileNames: z.array(z.string().nullish()).nullish(),
  createdBy: z.object({ name: z.string().nullish() }).nullish(),
});

/** Rows come grouped by date. */
const giddhClaimsPageSchema = z.object({
  page: z.number().int(),
  totalPages: z.number().int(),
  results: z.array(z.object({ entries: z.array(z.unknown()).nullish() })).nullish(),
});

export type Claim = {
  uniqueName: string;
  /** Null when Giddh sends a value we don't know; the row then shows no badge. */
  status: ClaimStatus | null;
  type: ClaimType | null;
  amount: number;
  currencySymbol: string;
  /** DD-MM-YYYY */
  date: string;
  accountName: string;
  description: string;
  /** Why it was rejected. */
  statusMessage: string;
  /** Receipt file ids, for the image route. */
  receipts: string[];
  createdBy: string;
};
export type ClaimsPage = { page: number; totalPages: number; claims: Claim[] };

const toStatus = (value: string | null | undefined): ClaimStatus | null =>
  Object.values(CLAIM_STATUS).find((status) => status === value?.toLowerCase()) ?? null;

const toType = (value: string | null | undefined): ClaimType | null =>
  Object.values(CLAIM_TYPE).find((type) => CLAIM_TYPE_API[type].query === value?.toLowerCase()) ??
  null;

/**
 * One row Giddh sends in a shape we don't know must not hide every other claim:
 * it is left out and reported through `onSkipped`.
 */
export function parseClaimsPage(
  body: unknown,
  onSkipped?: (error: z.ZodError) => void,
): ClaimsPage {
  const { page, totalPages, results } = giddhClaimsPageSchema.parse(body);
  const entries = (results ?? [])
    .flatMap((group) => group.entries ?? [])
    .flatMap((row) => {
      const parsed = giddhClaimSchema.safeParse(row);
      if (!parsed.success) onSkipped?.(parsed.error);
      return parsed.success ? [parsed.data] : [];
    });
  return {
    page,
    totalPages,
    claims: entries.map((entry) => ({
      uniqueName: entry.uniqueName,
      status: toStatus(entry.status),
      type: toType(entry.entryType),
      amount: entry.amount,
      currencySymbol: entry.currencySymbol ?? "",
      date: entry.entryDate,
      accountName: entry.particularAccount?.name ?? "",
      description: entry.description ?? "",
      statusMessage: entry.statusMessage ?? "",
      receipts: (entry.fileNames ?? []).filter((name): name is string => Boolean(name)),
      createdBy: entry.createdBy?.name ?? "",
    })),
  };
}

/** What the screen is showing. The server refuses the call if the session has moved on (D12). */
export const workspaceSchema = z.object({
  company: z.string().min(1),
  branch: z.string().default(""),
});
export type Workspace = z.infer<typeof workspaceSchema>;

/** Query of GET /api/claims. */
export const claimsQuerySchema = workspaceSchema
  .extend({
    from: z.string(),
    to: z.string(),
    page: z.coerce.number().int().positive(),
  })
  .refine(isValidRange);
export type ClaimsQuery = z.infer<typeof claimsQuerySchema>;
