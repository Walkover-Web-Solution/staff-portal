import { z } from "zod";

import { APP_CONFIG } from "@/config/app";
import {
  ACCOUNT_RESULT_TYPE,
  CLAIM_TYPE,
  CLAIM_TYPE_API,
  type ClaimType,
} from "@/constants/claims";
import { fromApiDate, fromInputDate } from "@/lib/formatters/date";
import { messages } from "@/messages";

import { workspaceSchema } from "./schema";

const text = messages.newClaim;

/** `brief-accounts` and `v3/account-search` both answer `{ results: [...] }` (discovery C4, P3). */
const giddhAccountsSchema = z.object({
  results: z
    .array(
      z.object({
        uniqueName: z.string().min(1),
        name: z.string().nullish(),
        type: z.string().nullish(),
      }),
    )
    .nullish(),
});

export const accountSchema = z.object({ uniqueName: z.string().min(1), name: z.string() });
export type Account = z.infer<typeof accountSchema>;

const toAccounts = (rows: z.infer<typeof giddhAccountsSchema>["results"]): Account[] =>
  (rows ?? []).map(({ uniqueName, name }) => ({ uniqueName, name: name || uniqueName }));

/** Giddh's order changes from call to call (seen live), so the list is sorted by name. */
export function parsePaymentModes(body: unknown): Account[] {
  return toAccounts(giddhAccountsSchema.parse(body).results).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

/** Only real accounts, not groups, as the mobile app does. */
export function parseLineItemAccounts(body: unknown): Account[] {
  const rows = giddhAccountsSchema.parse(body).results ?? [];
  return toAccounts(rows.filter((row) => row.type === ACCOUNT_RESULT_TYPE));
}

/** The upload answer also echoes the whole file; we keep only its id (discovery §8). */
export function parseUploadedReceipt(body: unknown): { uniqueName: string } {
  const { uniqueName } = z.object({ uniqueName: z.string().min(1) }).parse(body);
  return { uniqueName };
}

const isInputDate = (value: string) => fromApiDate(fromInputDate(value)) !== null;

/** What the person fills in. The three checks are the mobile app's (API guide #11). */
export const claimFormSchema = z.object({
  /** YYYY-MM-DD, as a date field gives it. */
  date: z.string().refine(isInputDate, text.dateInvalid),
  /** uniqueName of the chosen payment account. */
  paymentMode: z.string().min(1, text.paymentModeRequired),
  description: z.string().trim(),
  items: z
    .array(
      accountSchema.extend({
        amount: z.number({ error: text.amountRequired }).positive(text.amountRequired),
      }),
    )
    .min(1, text.itemsRequired),
});
export type ClaimForm = z.infer<typeof claimFormSchema>;

/** The sum of the amounts filled in so far. */
export const totalOf = (items: readonly { amount: number }[]): number =>
  items.reduce((sum, { amount }) => sum + (Number.isFinite(amount) ? amount : 0), 0);

/** Body of POST /api/claims: the form, plus what the form can't know by itself. */
export const createClaimSchema = claimFormSchema.extend({
  ...workspaceSchema.shape,
  type: z.enum([CLAIM_TYPE.expense, CLAIM_TYPE.income]),
  paymentMode: accountSchema,
  receipts: z.array(z.string().min(1)).max(APP_CONFIG.receipts.maxFiles),
});
export type CreateClaimInput = z.infer<typeof createClaimSchema>;

/** The `generate` body, exactly as the mobile app sends it (verified live, discovery §8). */
export function toGiddhClaimBody(input: CreateClaimInput) {
  return {
    description: input.description,
    transactions: input.items.map(({ amount, uniqueName, name }) => ({
      amount,
      particular: uniqueName,
      name,
    })),
    attachedFileUniqueNames: input.receipts,
    entryType: CLAIM_TYPE_API[input.type].body,
    entryDate: fromInputDate(input.date),
    chequeNumber: "",
    baseAccount: { name: input.paymentMode.name, uniqueName: input.paymentMode.uniqueName },
  };
}
export type GiddhClaimBody = ReturnType<typeof toGiddhClaimBody>;

export const toClaimType = (value: string): ClaimType | null =>
  Object.values(CLAIM_TYPE).find((type) => type === value) ?? null;
