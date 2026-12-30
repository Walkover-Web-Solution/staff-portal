/**
 * Every key the app keeps in the browser's own storage. Tokens are never
 * stored here: the session stays in an httpOnly cookie.
 *
 * `device` keys describe the device and stay after log-out.
 * `user` keys hold a person's work and are removed at log-out, or when a
 * different person signs in on the same device.
 */
type Scope = { company: string; branch: string };
const scoped = (name: string, { company, branch }: Scope) => `user:${name}:${company}:${branch}`;

export const STORAGE_PREFIX = "sp:";
export const USER_KEY_PREFIX = "user:";

export const STORAGE_KEYS = {
  theme: "device:theme",
  installDismissed: "device:install-dismissed",
  /**
   * Name, email and photo of the Google account last used to sign in, shown on the
   * sign-in page. Kept after log-out on purpose (D19). Never a token.
   */
  lastGoogleAccount: "device:last-google-account",
  /** Who the `user` keys belong to. */
  owner: "user:owner",
  /** Period and status last used on the claims list. */
  claimsFilters: (scope: Scope) => scoped("filters", scope),
  /** The status each claim had when last seen, to tell what changed since. */
  seenStatuses: (scope: Scope) => scoped("seen", scope),
  /** Mode of payment last used, offered again in the next claim. */
  lastPaymentMode: (scope: Scope) => scoped("payment-mode", scope),
  /** A claim that was started and not saved yet. */
  claimDraft: (scope: Scope, type: string, correcting = "") =>
    [scoped("draft", scope), type, correcting].filter(Boolean).join(":"),
} as const;

/** IndexedDB, used for what does not fit in plain storage: photos waiting to upload. */
export const OFFLINE_DB = {
  name: "staff-portal",
  version: 1,
  /** Claims waiting to upload, with their photos. */
  outbox: "outbox",
  /** Lists shown while offline: one record, `savedQueries`. */
  cache: "cache",
  savedQueries: "queries",
} as const;
