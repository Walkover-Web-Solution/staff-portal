import type { ZodType } from "zod";

/**
 * V2 readiness (not wired yet): every voucher type the app can submit is a
 * registered EntryDefinition. Screens render any registered type, so adding a
 * type in V2 means registering it, not rewriting screens.
 */
export type EntryFieldKind =
  "date" | "text" | "amount" | "account" | "paymentMode" | "receipts" | "lineItems";

export type EntryField = {
  name: string;
  kind: EntryFieldKind;
  /** Key into messages for the label and hint. */
  labelKey: string;
  hintKey?: string;
  required: boolean;
};

export type EntryDefinition<TForm, TApiBody> = {
  /** URL-safe id, e.g. "expense". */
  type: string;
  titleKey: string;
  schema: ZodType<TForm>;
  fields: readonly EntryField[];
  toApiBody: (form: TForm) => TApiBody;
};

/** V2: an entry waiting for approval in the Giddh panel. */
export const ENTRY_REQUEST_STATUS = {
  draft: "draft",
  submitted: "submitted",
  approved: "approved",
  rejected: "rejected",
} as const;
export type EntryRequestStatus = (typeof ENTRY_REQUEST_STATUS)[keyof typeof ENTRY_REQUEST_STATUS];

export type EntryRequest<TPayload = unknown> = {
  id: string;
  type: string;
  payload: TPayload;
  status: EntryRequestStatus;
  createdBy: { uniqueName: string; name: string };
  createdAt: string;
  updatedAt: string;
  statusMessage?: string;
};
