/** Cookie names. The session cookie is httpOnly and sealed (decision D3). */
export const COOKIE = {
  session: "pc_session",
  pendingTwoFactor: "pc_2fa",
} as const;

/** Pending two-factor context lives only long enough to type an OTP. */
export const PENDING_TWO_FACTOR_MAX_AGE_SECONDS = 10 * 60;
