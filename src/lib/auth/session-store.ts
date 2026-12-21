import type { LOGIN_REASON } from "@/constants/routes";
import { STORAGE_KEY } from "@/constants/storage";

import { type Session, sessionSchema } from "./session-schema";

type LoginReason = (typeof LOGIN_REASON)[keyof typeof LOGIN_REASON];

const SESSION_CHANGED_EVENT = "pc:session-changed";
const MS_PER_HOUR = 60 * 60 * 1000;

/** Why the last session ended, read once by the app shell for the sign-in notice. */
let endReason: LoginReason | undefined;

function local(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function notify(): void {
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
}

/** The raw stored value, stable between calls (for useSyncExternalStore). */
export function readRawSession(): string | null {
  return local()?.getItem(STORAGE_KEY.session) ?? null;
}

/** Validates a stored value. Returns null when absent or malformed. */
export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const parsed = sessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The stored Giddh session (decision D12), or null. */
export function readSession(): Session | null {
  return parseSession(readRawSession());
}

export function writeSession(session: Session): void {
  local()?.setItem(STORAGE_KEY.session, JSON.stringify(session));
  notify();
}

/** Signs out on this device. `reason` is shown on the sign-in page. */
export function clearSession(reason?: LoginReason): void {
  endReason = reason;
  local()?.removeItem(STORAGE_KEY.session);
  window.sessionStorage.removeItem(STORAGE_KEY.pendingTwoFactor);
  notify();
}

export function takeEndReason(): LoginReason | undefined {
  const reason = endReason;
  endReason = undefined;
  return reason;
}

/** Changes in this tab and in other tabs (the storage event). */
export function subscribeSession(onChange: () => void): () => void {
  window.addEventListener(SESSION_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SESSION_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function isExpired(session: Session, now = Date.now()): boolean {
  return new Date(session.expiresAt).getTime() <= now;
}

export function needsRenewal(
  session: Session,
  renewWithinHours: number,
  now = Date.now(),
): boolean {
  const msLeft = new Date(session.expiresAt).getTime() - now;
  return msLeft > 0 && msLeft < renewWithinHours * MS_PER_HOUR;
}
