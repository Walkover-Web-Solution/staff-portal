/**
 * Giddh API paths, verified in docs/discovery.md. Built here only, so a path
 * change is a one-line edit. Values are URL-encoded by the builders.
 */
const e = encodeURIComponent;

export const GIDDH_API = {
  googleLogin: () => "/v2/signup-with-google",
  otpLogin: () => "/v2/auth-login",
  verifyOtp: () => "/v2/verify-number",
  resendOtp: () => "/generate-otp",
  renewSession: (user: string) => `/users/${e(user)}/increment-session`,
  logout: (user: string) => `/users/${e(user)}/destroy-session`,
  companies: (user: string) => `/users/${e(user)}/v2/companies`,
  branches: (company: string) => `/company/${e(company)}/branch`,
  financialYears: (company: string) => `/company/${e(company)}/financial-year`,
  paymentModes: (company: string) => `/company/${e(company)}/brief-accounts`,
  accountSearch: (company: string) => `/company/${e(company)}/v3/account-search`,
  uploadReceipt: (company: string) => `/company/${e(company)}/ledger/upload`,
  /** Public by URL (Q18), so the app reads receipts with `uploadedFile` instead. */
  receiptImage: (company: string, file: string) => `/company/${e(company)}/image/${e(file)}`,
  /** A stored file as base64, with the session (Giddh API docs, Ledger › Get Uploaded File). */
  uploadedFile: (company: string, file: string) =>
    `/company/${e(company)}/ledger/upload/${e(file)}`,
  claims: (company: string) => `/company/${e(company)}/pettycash-manager/client-report`,
  createClaim: (company: string) => `/company/${e(company)}/pettycash-manager/generate`,
  claim: (company: string, claim: string) =>
    `/company/${e(company)}/pettycash-manager/ledger/${e(claim)}`,
} as const;

/** Every call about one company starts with this. */
export const COMPANY_PATH_PREFIX = "/company/";

/** Giddh error codes we act on. */
export const GIDDH_ERROR_CODE = {
  sessionExpired: "SESSION_EXPIRED_OR_INVALID",
} as const;

export const GIDDH_STATUS = {
  success: "success",
  error: "error",
} as const;

export const TWO_FACTOR_STATUS_CODE = "AUTHENTICATE_TWO_WAY";
