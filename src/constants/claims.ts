/** Claim types as shown in the UI. "income" is "sales" in the Giddh API. */
export const CLAIM_TYPE = {
  expense: "expense",
  income: "income",
} as const;
export type ClaimType = (typeof CLAIM_TYPE)[keyof typeof CLAIM_TYPE];

/** Values the Giddh API uses for each claim type (verified live, discovery §8). */
export const CLAIM_TYPE_API = {
  expense: { query: "expense", body: "Expense" },
  income: { query: "sales", body: "Sales" },
} as const satisfies Record<ClaimType, { query: string; body: string }>;

export const CLAIM_STATUS = {
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
} as const;
export type ClaimStatus = (typeof CLAIM_STATUS)[keyof typeof CLAIM_STATUS];

/** Home screen filter. "all" is a UI-only value. */
export const CLAIM_FILTER = { all: "all", ...CLAIM_STATUS } as const;
export type ClaimFilter = (typeof CLAIM_FILTER)[keyof typeof CLAIM_FILTER];

/** A claim saved on the device and not yet on the server. */
export const OUTBOX_STATE = {
  /** Will be sent by itself as soon as there is a connection. */
  waiting: "waiting",
  sending: "sending",
  /** The server refused it; the reason is shown. */
  failed: "failed",
  /** The connection dropped while sending, so it may or may not have arrived. */
  unconfirmed: "unconfirmed",
} as const;
export type OutboxState = (typeof OUTBOX_STATE)[keyof typeof OUTBOX_STATE];

/** Account groups searched for line items (mobile parity, API_USAGE_GUIDE #12). */
export const LINE_ITEM_ACCOUNT_GROUPS = {
  expense: ["operatingcost", "indirectexpenses"],
  income: ["otherincome", "revenuefromoperations"],
} as const satisfies Record<ClaimType, readonly string[]>;

/** `v3/account-search` also returns groups; the app shows only rows of this type (API guide #12). */
export const ACCOUNT_RESULT_TYPE = "ACCOUNT";

/** Multipart field name Giddh expects for a receipt (API guide #13). */
export const RECEIPT_UPLOAD_FIELD = "file";

/** Groups offered as payment modes (API_USAGE_GUIDE #14). */
export const PAYMENT_MODE_GROUPS = ["cash", "bankaccounts", "loanandoverdraft"] as const;

/** Columns of the claims list, all of which can be sorted. */
export const SORT_COLUMN = {
  request: "request",
  type: "type",
  raisedBy: "raisedBy",
  date: "date",
  amount: "amount",
  status: "status",
} as const;
export type SortColumn = (typeof SORT_COLUMN)[keyof typeof SORT_COLUMN];

export const SORT_DIRECTION = { ascending: "asc", descending: "desc" } as const;
export type SortDirection = (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];

export type ClaimSort = `${SortColumn}-${SortDirection}`;

/** Every order the list can take, by the name used in the address. */
export const CLAIM_SORT = Object.fromEntries(
  Object.values(SORT_COLUMN).flatMap((column) =>
    Object.values(SORT_DIRECTION).map((direction) => [
      `${column}-${direction}`,
      { column, direction },
    ]),
  ),
) as Record<ClaimSort, { column: SortColumn; direction: SortDirection }>;

/** Dates and amounts start with the newest and largest; words start at A. */
const FIRST_DIRECTION: Record<SortColumn, SortDirection> = {
  request: SORT_DIRECTION.ascending,
  type: SORT_DIRECTION.ascending,
  raisedBy: SORT_DIRECTION.ascending,
  date: SORT_DIRECTION.descending,
  amount: SORT_DIRECTION.descending,
  status: SORT_DIRECTION.ascending,
};

/** One press sorts, the next turns it round, the third goes back to Giddh's own order. */
export function nextSort(column: SortColumn, current: ClaimSort | null): ClaimSort | null {
  const first = FIRST_DIRECTION[column];
  const second =
    first === SORT_DIRECTION.ascending ? SORT_DIRECTION.descending : SORT_DIRECTION.ascending;
  if (current === `${column}-${first}`) return `${column}-${second}`;
  if (current === `${column}-${second}`) return null;
  return `${column}-${first}`;
}
