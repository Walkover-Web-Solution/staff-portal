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

/** Account groups searched for line items (mobile parity, API_USAGE_GUIDE #12). */
export const LINE_ITEM_ACCOUNT_GROUPS = {
  expense: ["operatingcost", "indirectexpenses"],
  income: ["otherincome", "revenuefromoperations"],
} as const satisfies Record<ClaimType, readonly string[]>;

/** Groups offered as payment modes (API_USAGE_GUIDE #14). */
export const PAYMENT_MODE_GROUPS = ["cash", "bankaccounts", "loanandoverdraft"] as const;
