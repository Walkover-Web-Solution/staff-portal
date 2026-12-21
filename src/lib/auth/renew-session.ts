import { APP_CONFIG } from "@/config/app";
import { GIDDH_API } from "@/constants/giddh-api";
import type { GiddhClient } from "@/lib/api/giddh-client";

import { giddhLoginBodySchema, sessionFromLogin } from "./login-response";
import { needsRenewal, readSession, writeSession } from "./session-store";

/** One renewal at a time, even when several screens ask together. */
let inFlight: Promise<void> | null = null;

/**
 * Decision D3: renew when less than 24 h is left. A failed renewal keeps the
 * current session; it still works until it expires.
 */
export function renewIfNeeded(giddh: GiddhClient): Promise<void> {
  const session = readSession();
  if (!session || !needsRenewal(session, APP_CONFIG.session.renewWithinHours)) {
    return Promise.resolve();
  }
  inFlight ??= giddh
    .request<unknown>({
      path: GIDDH_API.renewSession(session.user.uniqueName),
      method: "PUT",
      session,
    })
    .then((body) => writeSession(sessionFromLogin(giddhLoginBodySchema.parse(body), session)))
    .catch(() => undefined)
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
