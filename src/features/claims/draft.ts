import { z } from "zod";

import type { ClaimType } from "@/constants/claims";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { readStored, removeStored, writeStored } from "@/lib/storage/local-store";

import { accountSchema } from "./create-schema";
import type { Workspace } from "./schema";

const draftReceiptSchema = z.object({ name: z.string(), uniqueName: z.string().min(1) });
export type DraftReceipt = z.infer<typeof draftReceiptSchema>;

/** A claim someone started. Amounts may still be empty; nothing is checked until Save. */
const draftSchema = z.object({
  date: z.string(),
  paymentMode: z.string(),
  description: z.string(),
  items: z.array(accountSchema.extend({ amount: z.number().nullable().catch(null) })),
  /** Photos already on the server. One still waiting for a connection is not kept here. */
  receipts: z.array(draftReceiptSchema),
});
export type ClaimDraft = z.infer<typeof draftSchema>;

const hasContent = (draft: ClaimDraft) =>
  draft.description.trim() !== "" || draft.items.length > 0 || draft.receipts.length > 0;

/**
 * The claim being written, kept on the device per company, branch and type, so
 * a reload, a closed tab or a dead battery does not lose it (D15).
 */
export function claimDraft(scope: Workspace, type: ClaimType) {
  const key = STORAGE_KEYS.claimDraft(scope, type);
  let closed = false;
  return {
    read: (): ClaimDraft | null => {
      const draft = readStored(key, draftSchema);
      return draft && hasContent(draft) ? draft : null;
    },
    /** An empty form is not worth bringing back. Nothing is kept after `close`. */
    save: (draft: ClaimDraft) => {
      if (closed) return;
      if (hasContent(draft)) writeStored(key, draft);
      else removeStored(key);
    },
    /** The claim was saved or discarded: forget it for good. */
    close: () => {
      closed = true;
      removeStored(key);
    },
  };
}

/** The mode of payment used last in this company, offered again in the next claim. */
export function lastPaymentMode(scope: Workspace) {
  const key = STORAGE_KEYS.lastPaymentMode(scope);
  return {
    read: () => readStored(key, z.string()) ?? "",
    save: (uniqueName: string) => writeStored(key, uniqueName),
  };
}
