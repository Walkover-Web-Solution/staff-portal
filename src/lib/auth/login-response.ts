import { z } from "zod";

import { TWO_FACTOR_STATUS_CODE } from "@/constants/giddh-api";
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

/** Login answered with "verify your mobile first" (discovery §3, 2FA). */
export const giddhTwoFactorBodySchema = z.object({
  statusCode: z.literal(TWO_FACTOR_STATUS_CODE),
  contactNumber: z.coerce.string().min(1),
  countryCode: z.coerce.string().min(1),
});

export type GiddhTwoFactorBody = z.infer<typeof giddhTwoFactorBodySchema>;

/** What the login route tells the browser to do next. */
export type OtpLoginResult = { next: "home" } | { next: "verify" };

/** A login body is either a session or a two-factor challenge. */
export function parseLoginBody(
  body: unknown,
): { kind: "session"; body: GiddhLoginBody } | { kind: "twoFactor"; body: GiddhTwoFactorBody } {
  const twoFactor = giddhTwoFactorBodySchema.safeParse(body);
  if (twoFactor.success) return { kind: "twoFactor", body: twoFactor.data };
  return { kind: "session", body: giddhLoginBodySchema.parse(body) };
}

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
