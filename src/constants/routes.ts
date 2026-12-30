import type { ClaimType } from "./claims";
import { PLANNED, type PlannedFeature } from "./planned";

/** Every page URL in the app. Predictable for people and agents alike. */
export const ROUTES = {
  home: "/",
  login: "/login",
  verifyOtp: "/login/verify",
  companies: "/companies",
  branches: "/branches",
  pettyCash: "/petty-cash",
  chooseClaimType: "/petty-cash/new",
  newClaim: (type: ClaimType) => `/petty-cash/new/${type}`,
  /** The same form, started from a claim that was rejected. */
  correctClaim: (type: ClaimType, claimId: string) =>
    `/petty-cash/new/${type}?correct=${encodeURIComponent(claimId)}`,
  /** The same form, filled in from an earlier claim. */
  copyClaim: (type: ClaimType, claimId: string) =>
    `/petty-cash/new/${type}?copy=${encodeURIComponent(claimId)}`,
  /** One fixed page for every claim, so it also opens offline. The claim is named in the query. */
  claimDetails: "/petty-cash/claim",
  claim: (claimId: string) => `/petty-cash/claim?id=${encodeURIComponent(claimId)}`,
  /** A part of the portal that is shown but does not work yet. */
  planned: (feature: PlannedFeature) => `/coming-soon/${feature}`,
  offline: "/offline",
} as const;

/** Pages kept on the device after sign-in, so they open without a connection. */
export const OFFLINE_PAGES: readonly string[] = [
  ROUTES.companies,
  ROUTES.branches,
  ROUTES.pettyCash,
  ROUTES.chooseClaimType,
  ROUTES.newClaim("expense"),
  ROUTES.newClaim("income"),
  ROUTES.claimDetails,
  ...Object.values(PLANNED).map(ROUTES.planned),
];

/** Where receipt photos are served from (see API_ROUTES.receiptImage). */
export const RECEIPT_IMAGE_PATH = /^\/api\/companies\/[^/]+\/images\//;

/** Why the sign-in page was opened; shown as a one-line notice. */
export const LOGIN_REASON = { expired: "expired" } as const;

/** Pages a signed-out visitor may open. */
export const PUBLIC_ROUTES: readonly string[] = [ROUTES.login, ROUTES.verifyOtp, ROUTES.offline];

/** Our own BFF endpoints, called only from feature services. */
export const API_ROUTES = {
  session: "/api/auth/session",
  logout: "/api/auth/logout",
  otpLogin: "/api/auth/otp-login",
  googleLogin: "/api/auth/google-login",
  verifyOtp: "/api/auth/verify-otp",
  resendOtp: "/api/auth/resend-otp",
  companies: "/api/companies",
  selectedCompany: "/api/companies/selected",
  branches: "/api/branches",
  selectedBranch: "/api/branches/selected",
  claims: "/api/claims",
  claim: (claimId: string) => `/api/claims/${encodeURIComponent(claimId)}`,
  financialYears: "/api/financial-years",
  paymentModes: "/api/payment-modes",
  accounts: "/api/accounts",
  receipts: "/api/receipts",
  /** Receipt images are served by us with the session, never straight from Giddh (D5). */
  receiptImage: (company: string, file: string) =>
    `/api/companies/${encodeURIComponent(company)}/images/${encodeURIComponent(file)}`,
} as const;
