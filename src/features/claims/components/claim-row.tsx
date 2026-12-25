import { Paperclip } from "lucide-react";
import Link from "next/link";

import { AmountText } from "@/components/shared/amount-text";
import { StatusBadge } from "@/components/shared/status-badge";
import { CLAIM_STATUS } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { ROVING_ITEM } from "@/lib/keyboard/roving";
import { formatDisplayDate, fromApiDate } from "@/lib/formatters/date";
import { formatMessage, messages } from "@/messages";

import type { Claim } from "../schema";

const receiptLabel = (count: number) =>
  count === 1 ? messages.claims.oneReceipt : formatMessage(messages.claims.receiptCount, { count });

/** One claim in the list. The whole row opens its details. */
export function ClaimRow({ claim }: { claim: Claim }) {
  const date = fromApiDate(claim.date);
  const details = [
    date ? formatDisplayDate(date) : claim.date,
    claim.type ? messages.claims.types[claim.type] : null,
  ].filter(Boolean);
  return (
    <li data-testid={TEST_IDS.claimRow}>
      <Link
        href={ROUTES.claim(claim.uniqueName)}
        {...ROVING_ITEM}
        data-testid={TEST_IDS.claimLink}
        className="flex items-start justify-between gap-4 p-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="min-w-0">
          <p className="font-medium break-words">{claim.accountName}</p>
          <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
          {claim.description ? (
            <p className="mt-1 text-sm break-words">{claim.description}</p>
          ) : null}
          {claim.status === CLAIM_STATUS.rejected && claim.statusMessage ? (
            <p className="mt-1 text-sm break-words text-status-rejected">
              {formatMessage(messages.claims.rejectedReason, { reason: claim.statusMessage })}
            </p>
          ) : null}
          {claim.receipts.length > 0 ? (
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <Paperclip aria-hidden className="size-3.5" />
              {receiptLabel(claim.receipts.length)}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <AmountText
            amount={claim.amount}
            currencySymbol={claim.currencySymbol}
            className="font-medium"
          />
          {claim.status ? (
            <StatusBadge status={claim.status} label={messages.claims.filters[claim.status]} />
          ) : null}
        </div>
      </Link>
    </li>
  );
}
