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
});

/** Rows come grouped by date. */
const giddhClaimsPageSchema = z.object({
  page: z.number().int(),
  totalPages: z.number().int(),
  results: z.array(z.object({ entries: z.array(giddhClaimSchema).nullish() })).nullish(),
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
};
export type ClaimsPage = { page: number; totalPages: number; claims: Claim[] };

const toStatus = (value: string | null | undefined): ClaimStatus | null =>
  Object.values(CLAIM_STATUS).find((status) => status === value?.toLowerCase()) ?? null;

const toType = (value: string | null | undefined): ClaimType | null =>
  Object.values(CLAIM_TYPE).find((type) => CLAIM_TYPE_API[type].query === value?.toLowerCase()) ??
  null;

export function parseClaimsPage(body: unknown): ClaimsPage {
  const { page, totalPages, results } = giddhClaimsPageSchema.parse(body);
  const entries = (results ?? []).flatMap((group) => group.entries ?? []);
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
    })),
  };
}

/** Query of GET /api/claims. `company` and `branch` say what the screen is showing. */
export const claimsQuerySchema = z
  .object({
    company: z.string().min(1),
    branch: z.string().default(""),
    from: z.string(),
    to: z.string(),
    page: z.coerce.number().int().positive(),
  })
  .refine(isValidRange);
export type ClaimsQuery = z.infer<typeof claimsQuerySchema>;
