import { z } from "zod";

import { CLAIM_STATUS, type ClaimStatus } from "@/constants/claims";

import type { Account } from "./create-schema";

const named = z.object({ uniqueName: z.string().nullish(), name: z.string().nullish() });

/** `pettycash-manager/ledger/{entry}` (Giddh API docs, Ledger). Only what the app uses. */
const giddhRecordSchema = z.object({
  description: z.string().nullish(),
  transactions: z.array(z.object({ amount: z.number(), particular: named.nullish() })).nullish(),
  /** The account it was paid from or into. */
  particular: named.nullish(),
  pettyCashEntryStatus: z
    .object({
      status: z.string().nullish(),
      updatedAt: z.string().nullish(),
      updatedBy: named.nullish(),
    })
    .nullish(),
});

/** One claim in full: its lines, and who changed it last. */
export type ClaimRecord = {
  items: (Account & { amount: number })[];
  /** uniqueName, or empty when Giddh names none. */
  paymentMode: string;
  description: string;
  lastChange: { status: ClaimStatus; by: string; at: string } | null;
};

export function parseClaimRecord(body: unknown): ClaimRecord {
  const {
    transactions,
    particular,
    description,
    pettyCashEntryStatus: change,
  } = giddhRecordSchema.parse(body);
  const status = Object.values(CLAIM_STATUS).find((item) => item === change?.status?.toLowerCase());
  return {
    items: (transactions ?? []).flatMap(({ amount, particular: account }) =>
      account?.uniqueName
        ? [{ uniqueName: account.uniqueName, name: account.name || account.uniqueName, amount }]
        : [],
    ),
    paymentMode: particular?.uniqueName ?? "",
    description: description ?? "",
    lastChange: status
      ? { status, by: change?.updatedBy?.name ?? "", at: change?.updatedAt ?? "" }
      : null,
  };
}
