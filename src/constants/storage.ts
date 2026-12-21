/**
 * Browser storage keys (decision D12). The Giddh session lives in localStorage,
 * where page scripts can read it, as in the mobile app.
 */
export const STORAGE_KEY = {
  session: "pc_session",
  pendingTwoFactor: "pc_2fa",
} as const;

/** Pending two-factor context lives only long enough to type an OTP. */
export const PENDING_TWO_FACTOR_MAX_AGE_SECONDS = 10 * 60;
