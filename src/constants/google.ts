/**
 * Google sign-in, done the way the Giddh panel does it: Google's own script
 * opens a pop-up and hands back an access token, which Giddh then checks.
 */
export const GOOGLE_SIGN_IN = {
  scriptUrl: "https://accounts.google.com/gsi/client",
  /** Name, email and photo of the account, read by our server for the "last account" button. */
  userInfoUrl: "https://www.googleapis.com/oauth2/v3/userinfo",
  scope: "email profile",
  /** Google's own mark, shown on the button as its branding rules ask. */
  markSrc: "/icons/google.svg",
  /** Makes Google show its account list even when one account is signed in. */
  promptSelectAccount: "select_account",
} as const;

/** Why the pop-up gave no token. */
export const GOOGLE_SIGN_IN_FAILURE = {
  /** The person closed the pop-up. */
  closed: "closed",
  /** The browser did not let the pop-up open. */
  blocked: "blocked",
  /** Google's script is not on the page. */
  notLoaded: "not-loaded",
  /** Google refused, or answered without a token. */
  refused: "refused",
} as const;

export type GoogleSignInFailure =
  (typeof GOOGLE_SIGN_IN_FAILURE)[keyof typeof GOOGLE_SIGN_IN_FAILURE];
