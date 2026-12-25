import "server-only";

import { APP_CONFIG } from "@/config/app";
import { GIDDH_API } from "@/constants/giddh-api";
import { giddhRequest } from "@/lib/api/giddh-client";

import { giddhLoginBodySchema, sessionFromLogin } from "./login-response";
import { needsRenewal, writeSession } from "./session";
import type { Session } from "./session-schema";

/** One renewal per session at a time, even when several requests arrive together. */
const inFlight = new Map<string, Promise<Session>>();

async function renew(session: Session): Promise<Session> {
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.renewSession(session.user.uniqueName),
    method: "PUT",
    session,
  });
  const renewed = sessionFromLogin(giddhLoginBodySchema.parse(body), session);
  await writeSession(renewed);
  return renewed;
}

/**
 * Decision D3: renew when less than 24 h is left. A failed renewal keeps the
 * current session; it still works until it expires.
 */
export async function renewIfNeeded(session: Session): Promise<Session> {
  if (!needsRenewal(session, APP_CONFIG.session.renewWithinHours)) return session;
  const existing = inFlight.get(session.sessionId);
  if (existing) return existing;
  const pending = renew(session)
    .catch(() => session)
    .finally(() => inFlight.delete(session.sessionId));
  inFlight.set(session.sessionId, pending);
  return pending;
}
