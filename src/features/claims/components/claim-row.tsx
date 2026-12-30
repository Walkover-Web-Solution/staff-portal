import { Paperclip } from "lucide-react";
import Link from "next/link";

import { AmountText } from "@/components/shared/amount-text";
import { CLAIM_STATUS } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { daysSince, formatDisplayDate, fromApiDate } from "@/lib/formatters/date";
import { ROVING_ITEM } from "@/lib/keyboard/roving";
import { cn } from "@/lib/utils";
import { formatMessage, messages } from "@/messages";

import type { Claim } from "../schema";
import { COLUMNS } from "./claim-columns";
import { ClaimProgress } from "./claim-progress";

const receiptLabel = (count: number) =>
  count === 1 ? messages.claims.oneReceipt : formatMessage(messages.claims.receiptCount, { count });

/** How old a waiting claim is, by its own date: Giddh's list does not say when it was sent. */
function ageLabel(date: Date | null): string | null {
  const days = date ? daysSince(date) : 0;
  if (days < 1) return null;
  return days === 1 ? messages.claims.ageOne : formatMessage(messages.claims.age, { count: days });
}

/** One claim in the list. The whole row opens its details; a rejected one can be corrected. */
export function ClaimRow({ claim }: { claim: Claim }) {
  const parsed = fromApiDate(claim.date);
  const date = parsed ? formatDisplayDate(parsed) : claim.date;
  const type = claim.type ? messages.claims.types[claim.type] : "";
  const age = claim.status === CLAIM_STATUS.pending ? ageLabel(parsed) : null;
  const isRejected = claim.status === CLAIM_STATUS.rejected;
  return (
    <li data-testid={TEST_IDS.claimRow} className="hover:bg-accent">
      <Link
        href={ROUTES.claim(claim.uniqueName)}
        {...ROVING_ITEM}
        data-testid={TEST_IDS.claimLink}
        className={cn(
          "flex items-start justify-between gap-4 px-4 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring lg:px-5",
          COLUMNS,
        )}
      >
        <div className="min-w-0">
          <p className="font-medium break-words text-primary">{claim.accountName}</p>
          <p className="text-sm text-muted-foreground lg:hidden">
            {type ? `${type}, ${date}` : date}
          </p>
          {claim.description ? (
            <p className="mt-1 text-sm break-words">{claim.description}</p>
          ) : null}
          {claim.receipts.length > 0 ? (
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <Paperclip aria-hidden className="size-3.5" />
              {receiptLabel(claim.receipts.length)}
            </p>
          ) : null}
        </div>
        <p className="hidden text-sm lg:block">{type}</p>
        <p className="hidden text-sm break-words lg:block">{claim.createdBy}</p>
        <p className="hidden text-sm lg:block">{date}</p>
        {/* In a narrow window the amount and the state sit together on the right. */}
        <div className="flex max-w-1/2 shrink-0 flex-col items-end gap-1 text-right lg:contents">
          <AmountText
            amount={claim.amount}
            currencySymbol={claim.currencySymbol}
            className="font-medium lg:text-right"
          />
          <div className="min-w-0 lg:text-left">
            {claim.status ? <ClaimProgress status={claim.status} /> : null}
            {age ? (
              <p data-testid={TEST_IDS.claimAge} className="text-sm text-muted-foreground">
                {age}
              </p>
            ) : null}
            {isRejected && claim.statusMessage ? (
              <p className="text-sm break-words">
                {formatMessage(messages.claims.rejectedReason, { reason: claim.statusMessage })}
              </p>
            ) : null}
          </div>
        </div>
      </Link>
      {isRejected && claim.type ? (
        <div className={cn("-mt-3 flex justify-end px-4 pb-2 lg:px-5", COLUMNS)}>
          <Link
            href={ROUTES.correctClaim(claim.type, claim.uniqueName)}
            data-testid={TEST_IDS.claimCorrect}
            className="inline-flex min-h-touch items-center text-sm font-medium text-primary underline-offset-4 hover:underline lg:col-start-6"
          >
            {messages.claims.correct}
          </Link>
        </div>
      ) : null}
    </li>
  );
}
