import { APP_CONFIG } from "@/config/app";
import { CLAIM_STATUS, type ClaimType } from "@/constants/claims";
import { fromApiDate, toApiDate } from "@/lib/formatters/date";
import type { DateRange } from "@/lib/formatters/date-range";

import type { Claim } from "./schema";

/** The days around a claim's date in which the same amount looks like the same claim. */
export function similarRange(date: string): DateRange | null {
  const day = fromApiDate(date);
  if (!day) return null;
  const shifted = (days: number) =>
    toApiDate(new Date(day.getFullYear(), day.getMonth(), day.getDate() + days));
  return { from: shifted(-APP_CONFIG.similarClaimDays), to: shifted(APP_CONFIG.similarClaimDays) };
}

type Written = { type: ClaimType; total: number; replaces?: string };

const inPaise = (amount: number) => Math.round(amount * 100);

/** A claim already sent, of the same type and total. A rejected one is meant to be sent again. */
export function findSimilar(claims: Claim[], { type, total, replaces }: Written): Claim | null {
  if (total <= 0) return null;
  return (
    claims.find(
      (claim) =>
        claim.uniqueName !== replaces &&
        claim.status !== CLAIM_STATUS.rejected &&
        claim.type === type &&
        inPaise(claim.amount) === inPaise(total),
    ) ?? null
  );
}
