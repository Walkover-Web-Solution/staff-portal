import { AmountText } from "@/components/shared/amount-text";
import { StatusBadge } from "@/components/shared/status-badge";
import { CLAIM_STATUS } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { formatDisplayDate, fromApiDate } from "@/lib/formatters/date";
import { formatMessage, messages } from "@/messages";

import type { Claim } from "../schema";

export function ClaimRow({ claim }: { claim: Claim }) {
  const date = fromApiDate(claim.date);
  const details = [
    date ? formatDisplayDate(date) : claim.date,
    claim.type ? messages.claims.types[claim.type] : null,
  ].filter(Boolean);
  return (
    <li data-testid={TEST_IDS.claimRow} className="flex items-start justify-between gap-4 p-4">
      <div className="min-w-0">
        <p className="font-medium break-words">{claim.accountName}</p>
        <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        {claim.description ? <p className="mt-1 text-sm break-words">{claim.description}</p> : null}
        {claim.status === CLAIM_STATUS.rejected && claim.statusMessage ? (
          <p className="mt-1 text-sm break-words text-status-rejected">
            {formatMessage(messages.claims.rejectedReason, { reason: claim.statusMessage })}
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
    </li>
  );
}
