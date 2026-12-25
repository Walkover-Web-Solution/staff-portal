/** Query-string names. What a screen shows is in its address, so a reload or a shared link shows the same. */
export const URL_PARAM = {
  /** Claims list: date shortcut. */
  period: "period",
  /** Claims list: custom dates, DD-MM-YYYY. */
  from: "from",
  to: "to",
  /** Claims list: status. */
  status: "status",
  /** Search text on the company, branch and account lists. */
  search: "q",
  /** Claim details: which claim. */
  claim: "id",
} as const;
