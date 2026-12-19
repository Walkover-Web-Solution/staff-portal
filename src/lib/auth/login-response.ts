import { z } from "zod";

import { toRegion } from "@/constants/regions";
import { fromApiDateTime } from "@/lib/formatters/date";

import type { Session } from "./session-schema";

/**
 * Login, verify-number and increment-session all return this body (test docs §7).
 * Only the fields we use are validated.
 */
export const giddhLoginBodySchema = z.object({
  user: z.object({
    uniqueName: z.string().min(1),
    name: z.string().default(""),
    email: z.string().default(""),
  }),
  session: z.object({ id: z.string().min(1), expiresAt: z.string().min(1) }),
  loggedInRegion: z.string().optional(),
});

export type GiddhLoginBody = z.infer<typeof giddhLoginBodySchema>;

/** Builds our session from a Giddh login body, keeping the selected company and branch. */
export function sessionFromLogin(body: GiddhLoginBody, previous?: Session | null): Session {
  const expiresAt = fromApiDateTime(body.session.expiresAt);
  if (!expiresAt) throw new Error("Giddh returned an unreadable session expiry");
  return {
    sessionId: body.session.id,
    expiresAt: expiresAt.toISOString(),
    region: previous?.region ?? toRegion(body.loggedInRegion),
    user: body.user,
    company: previous?.company,
    branch: previous?.branch,
  };
}
