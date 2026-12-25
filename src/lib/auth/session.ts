import "server-only";

import { sealData, unsealData } from "iron-session";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { getServerEnv } from "@/config/env";
import { COOKIE } from "@/constants/cookies";

import { type Session, sessionSchema } from "./session-schema";

const MS_PER_SECOND = 1000;

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: getServerEnv().NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  };
}

/** Reads and validates the sealed session cookie. Returns null when absent, tampered or malformed. */
export async function readSession(): Promise<Session | null> {
  const sealed = (await cookies()).get(COOKIE.session)?.value;
  if (!sealed) return null;
  // Unsealing checks the seal's age against the clock. `io()` tells Next this read
  // belongs to the request, not to a page prepared ahead of time (Cache Components).
  await io();
  try {
    const data = await unsealData<unknown>(sealed, { password: getServerEnv().SESSION_PASSWORD });
    const parsed = sessionSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Seals the session into an httpOnly cookie that expires with the Giddh session. */
export async function writeSession(session: Session): Promise<void> {
  const ttlSeconds = (new Date(session.expiresAt).getTime() - Date.now()) / MS_PER_SECOND;
  const sealed = await sealData(session, {
    password: getServerEnv().SESSION_PASSWORD,
    ttl: Math.max(1, Math.ceil(ttlSeconds)),
  });
  (await cookies()).set(COOKIE.session, sealed, cookieOptions(ttlSeconds));
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE.session);
  store.delete(COOKIE.pendingTwoFactor);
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
  return msLeft > 0 && msLeft < renewWithinHours * 60 * 60 * MS_PER_SECOND;
}
