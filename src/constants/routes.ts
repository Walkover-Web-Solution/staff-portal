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

/** Pages a signed-out visitor may open. */
export const PUBLIC_ROUTES: readonly string[] = [ROUTES.login, ROUTES.verifyOtp, ROUTES.offline];

/** Our own BFF endpoints, called only from feature services. */
export const API_ROUTES = {
  session: "/api/auth/session",
  logout: "/api/auth/logout",
  otpLogin: "/api/auth/otp-login",
  verifyOtp: "/api/auth/verify-otp",
  resendOtp: "/api/auth/resend-otp",
  companies: "/api/companies",
  selectedCompany: "/api/companies/selected",
  branches: "/api/branches",
  selectedBranch: "/api/branches/selected",
  claims: "/api/claims",
  financialYears: "/api/financial-years",
} as const;
