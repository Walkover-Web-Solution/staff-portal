import type { ClaimType } from "./claims";

/** Every page URL in the app. Predictable for people and agents alike. */
export const ROUTES = {
  home: "/",
  login: "/login",
  verifyOtp: "/login/verify",
  companies: "/companies",
  branches: "/branches",
  pettyCash: "/petty-cash",
  newClaim: (type: ClaimType) => `/petty-cash/new/${type}`,
  claim: (claimId: string) => `/petty-cash/${encodeURIComponent(claimId)}`,
  offline: "/offline",
} as const;

/** Why the sign-in page was opened; shown as a one-line notice. */
export const LOGIN_REASON = { expired: "expired" } as const;
