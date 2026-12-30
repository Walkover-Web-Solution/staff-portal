"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app";
import type { ClaimStatus } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { formatAmount } from "@/lib/formatters/currency";
import { formatMessage, messages } from "@/messages";

import type { Claim } from "../schema";

const TONE: Record<ClaimStatus, string> = {
  pending: "text-status-pending",
  approved: "text-status-approved",
  rejected: "text-status-rejected",
};

type UpdatesNoticeProps = { updates: Claim[]; onSeen: () => void };

/** What was approved or rejected since this person last looked. */
export function UpdatesNotice({ updates, onSeen }: UpdatesNoticeProps) {
  const text = messages.updates;
  if (updates.length === 0) return null;
  const shown = updates.slice(0, APP_CONFIG.updatesShown);
  const more = updates.length - shown.length;
  return (
    <section
      data-testid={TEST_IDS.updates}
      aria-label={text.title}
      className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-lg border bg-card px-5 py-3"
    >
      <div className="min-w-0">
        <h2 className="font-semibold">{text.title}</h2>
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {shown.map((claim) => (
            <li key={claim.uniqueName}>
              <Link
                href={ROUTES.claim(claim.uniqueName)}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {claim.accountName}, {formatAmount(claim.amount, claim.currencySymbol)}
              </Link>{" "}
              {claim.status ? (
                <span className={TONE[claim.status]}>{messages.claims.progress[claim.status]}</span>
              ) : null}
            </li>
          ))}
          {more > 0 ? (
            <li className="text-muted-foreground">{formatMessage(text.more, { count: more })}</li>
          ) : null}
        </ul>
      </div>
      <Button
        variant="outline"
        data-testid={TEST_IDS.updatesSeen}
        className="min-h-touch"
        onClick={onSeen}
      >
        {text.seen}
      </Button>
    </section>
  );
}
