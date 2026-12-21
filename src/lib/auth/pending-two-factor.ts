import "server-only";

import { sealData, unsealData } from "iron-session";
import { cookies } from "next/headers";
import { z } from "zod";

import { getServerEnv } from "@/config/env";
import { COOKIE, PENDING_TWO_FACTOR_MAX_AGE_SECONDS } from "@/constants/cookies";
import { REGION } from "@/constants/regions";

/** Who is halfway through two-factor sign-in. Lives in a short httpOnly cookie. */
const pendingSchema = z.object({
  mobileNumber: z.string().min(1),
  countryCode: z.string().min(1),
  region: z.enum([REGION.india, REGION.unitedKingdom]),
});

export type PendingTwoFactor = z.infer<typeof pendingSchema>;

export async function writePendingTwoFactor(pending: PendingTwoFactor): Promise<void> {
  const sealed = await sealData(pending, {
    password: getServerEnv().SESSION_PASSWORD,
    ttl: PENDING_TWO_FACTOR_MAX_AGE_SECONDS,
  });
  (await cookies()).set(COOKIE.pendingTwoFactor, sealed, {
    httpOnly: true,
    secure: getServerEnv().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_TWO_FACTOR_MAX_AGE_SECONDS,
  });
}

export async function readPendingTwoFactor(): Promise<PendingTwoFactor | null> {
  const sealed = (await cookies()).get(COOKIE.pendingTwoFactor)?.value;
  if (!sealed) return null;
  try {
    const data = await unsealData<unknown>(sealed, { password: getServerEnv().SESSION_PASSWORD });
    const parsed = pendingSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearPendingTwoFactor(): Promise<void> {
  (await cookies()).delete(COOKIE.pendingTwoFactor);
}

/** Shows only the last digits, e.g. "+91 ••••••3210". */
export function maskContact(pending: Pick<PendingTwoFactor, "countryCode" | "mobileNumber">) {
  const visible = pending.mobileNumber.slice(-4);
  const hidden = "•".repeat(Math.max(0, pending.mobileNumber.length - visible.length));
  return `+${pending.countryCode} ${hidden}${visible}`;
}
