import { z } from "zod";

import { REGION } from "@/constants/regions";
import { PENDING_TWO_FACTOR_MAX_AGE_SECONDS, STORAGE_KEY } from "@/constants/storage";

const MS_PER_SECOND = 1000;

/** Who is halfway through two-factor sign-in. Lives in sessionStorage for 10 minutes (D12). */
const storedSchema = z.object({
  mobileNumber: z.string().min(1),
  countryCode: z.string().min(1),
  region: z.enum([REGION.india, REGION.unitedKingdom]),
  expiresAt: z.number(),
});

export type PendingTwoFactor = Omit<z.infer<typeof storedSchema>, "expiresAt">;

export function writePendingTwoFactor(pending: PendingTwoFactor, now = Date.now()): void {
  const expiresAt = now + PENDING_TWO_FACTOR_MAX_AGE_SECONDS * MS_PER_SECOND;
  window.sessionStorage.setItem(
    STORAGE_KEY.pendingTwoFactor,
    JSON.stringify({ ...pending, expiresAt }),
  );
}

/** Validates a stored value. Returns null when absent, malformed or older than 10 minutes. */
export function parsePendingTwoFactor(
  raw: string | null,
  now = Date.now(),
): PendingTwoFactor | null {
  if (!raw) return null;
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.expiresAt <= now) return null;
    const { mobileNumber, countryCode, region } = parsed.data;
    return { mobileNumber, countryCode, region };
  } catch {
    return null;
  }
}

export function readPendingTwoFactor(): PendingTwoFactor | null {
  return parsePendingTwoFactor(window.sessionStorage.getItem(STORAGE_KEY.pendingTwoFactor));
}

export function clearPendingTwoFactor(): void {
  window.sessionStorage.removeItem(STORAGE_KEY.pendingTwoFactor);
}

/** Shows only the last digits, e.g. "+91 ••••••3210". */
export function maskContact(pending: Pick<PendingTwoFactor, "countryCode" | "mobileNumber">) {
  const visible = pending.mobileNumber.slice(-4);
  const hidden = "•".repeat(Math.max(0, pending.mobileNumber.length - visible.length));
  return `+${pending.countryCode} ${hidden}${visible}`;
}
