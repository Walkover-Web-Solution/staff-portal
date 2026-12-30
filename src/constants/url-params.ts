/** Query-string names. What a screen shows is in its address, so a reload or a shared link shows the same. */
export const URL_PARAM = {
  /** Claims list: date shortcut. */
  period: "period",
  /** Claims list: custom dates, DD-MM-YYYY. */
  from: "from",
  to: "to",
  /** Claims list: status. */
  status: "status",
  /** Claims list: column and direction. */
  sort: "sort",
  /** Search text on the claims, company, branch and account lists. */
  search: "q",
  /** Claim details: which claim. */
  claim: "id",
  /** New claim: the rejected claim it replaces. */
  correct: "correct",
  /** New claim: an earlier claim to start from. */
  copy: "copy",
} as const;
