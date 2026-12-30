"use client";

import { Bell, Copy } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useId } from "react";

import { AmountText } from "@/components/shared/amount-text";
import { EmptyState } from "@/components/shared/empty-state";
import { SoonBadge } from "@/components/shared/soon-badge";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CLAIM_STATUS } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { URL_PARAM } from "@/constants/url-params";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { useQueriesRestored } from "@/lib/api/use-queries-restored";
import { formatAmount } from "@/lib/formatters/currency";
import { formatDisplayDate, fromApiDate } from "@/lib/formatters/date";
import { useCopy } from "@/lib/use-copy";
import { formatMessage, messages } from "@/messages";

import { useCachedClaim, useClaimRecord } from "../create-hooks";
import type { Workspace } from "../schema";
import { ClaimHistory } from "./claim-history";
import { ClaimStops } from "./claim-progress";
import { ReceiptGallery } from "./receipt-gallery";

/** One claim, read-only (F9). The mobile app has no edit or delete here either. */
export function ClaimDetailsScreen() {
  const claimId = useSearchParams().get(URL_PARAM.claim) ?? "";
  return (
    <WorkspaceGate>{(scope) => <ClaimDetails scope={scope} claimId={claimId} />}</WorkspaceGate>
  );
}

const backToClaims = (
  <Button asChild variant="outline" className="min-h-touch">
    <Link href={ROUTES.pettyCash} data-testid={TEST_IDS.backToClaims}>
      {messages.claimDetails.backToClaims}
    </Link>
  </Button>
);

function ClaimDetails({ scope, claimId }: { scope: Workspace; claimId: string }) {
  const text = messages.claimDetails;
  const receiptsId = useId();
  const copy = useCopy();
  const claim = useCachedClaim(scope, claimId);
  const record = useClaimRecord(scope, claimId);
  const restored = useQueriesRestored();
  if (!claim && !restored) return <LoadingState />;
  if (!claim) {
    return (
      <EmptyState title={text.notLoadedTitle} hint={text.notLoadedHint} action={backToClaims} />
    );
  }
  const date = fromApiDate(claim.date);
  const shownDate = date ? formatDisplayDate(date) : claim.date;
  const reminder = formatMessage(text.reminderText, {
    account: claim.accountName,
    amount: formatAmount(claim.amount, claim.currencySymbol),
    date: shownDate,
    name: claim.createdBy,
    id: claim.uniqueName,
  });

  return (
    <div data-testid={TEST_IDS.claimDetails} className="flex flex-col gap-6">
      {claim.status ? (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="p-4 sm:p-6">
            <ClaimStops status={claim.status} raisedBy={claim.createdBy} />
          </div>
          {claim.status === CLAIM_STATUS.rejected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-status-rejected-bg px-4 py-4 text-status-rejected sm:px-6">
              <p className="min-w-0 font-medium break-words">
                {claim.statusMessage || messages.claims.progress.rejected}
              </p>
              {claim.type ? (
                <Button asChild className="min-h-touch">
                  <Link
                    href={ROUTES.correctClaim(claim.type, claim.uniqueName)}
                    data-testid={TEST_IDS.claimCorrect}
                  >
                    {messages.claims.correct}
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      <ClaimHistory
        claim={claim}
        // Not asked for while offline, and refused is an answer too: the list still tells enough.
        record={record.isLoading ? undefined : (record.data ?? null)}
      />
      <PlannedComments />
      <dl className="divide-y rounded-lg border bg-card">
        <Row label={text.id}>
          <span className="flex items-center gap-2">
            <span data-testid={TEST_IDS.claimId} className="min-w-0 break-all">
              {claim.uniqueName}
            </span>
            <Button
              variant="ghost"
              size="icon"
              data-testid={TEST_IDS.claimIdCopy}
              aria-label={text.copyId}
              className="size-touch shrink-0"
              onClick={() => void copy(claim.uniqueName)}
            >
              <Copy aria-hidden />
            </Button>
          </span>
        </Row>
        <Row label={text.amount}>
          <AmountText
            amount={claim.amount}
            currencySymbol={claim.currencySymbol}
            className="font-medium"
          />
        </Row>
        {claim.type ? <Row label={text.type}>{messages.claims.types[claim.type]}</Row> : null}
        <Row label={text.date}>{shownDate}</Row>
        {claim.accountName ? <Row label={text.account}>{claim.accountName}</Row> : null}
        {claim.createdBy ? <Row label={text.createdBy}>{claim.createdBy}</Row> : null}
        {claim.description ? <Row label={text.description}>{claim.description}</Row> : null}
      </dl>
      <section aria-labelledby={receiptsId}>
        <h2 id={receiptsId} className="mb-2 text-base font-medium">
          {text.receipts}
        </h2>
        <ReceiptGallery company={scope.company} files={claim.receipts} />
      </section>
      <div className="flex flex-wrap gap-3">
        {claim.type && claim.status !== CLAIM_STATUS.rejected ? (
          <Button asChild variant="outline" className="min-h-touch">
            <Link
              href={ROUTES.copyClaim(claim.type, claim.uniqueName)}
              data-testid={TEST_IDS.claimCopy}
            >
              <Copy aria-hidden />
              {text.copy}
            </Link>
          </Button>
        ) : null}
        {claim.status === CLAIM_STATUS.pending ? (
          <Button
            variant="outline"
            className="min-h-touch"
            data-testid={TEST_IDS.claimReminder}
            onClick={() => void copy(reminder)}
          >
            <Bell aria-hidden />
            {text.reminder}
          </Button>
        ) : null}
        {claim.status === CLAIM_STATUS.pending ? (
          <Button
            variant="outline"
            disabled
            title={messages.plannedPage.withdrawHint}
            data-testid={TEST_IDS.plannedWithdraw}
            className="min-h-touch disabled:opacity-100"
          >
            {messages.plannedPage.withdraw}
            <SoonBadge />
          </Button>
        ) : null}
        {backToClaims}
      </div>
    </div>
  );
}

/** Where the maker and the checker will talk about a request. Giddh has no call for it yet. */
function PlannedComments() {
  const id = useId();
  const text = messages.plannedPage;
  return (
    <section aria-labelledby={id} data-testid={TEST_IDS.plannedComments}>
      <div className="mb-2 flex items-center gap-3">
        <h2 id={id} className="text-base font-medium">
          {text.comments}
        </h2>
        <SoonBadge />
      </div>
      <div className="rounded-lg border bg-card px-5 py-4">
        <p className="text-sm text-muted-foreground">{text.commentsHint}</p>
        <Textarea
          disabled
          aria-label={text.comments}
          placeholder={text.commentsPlaceholder}
          className="mt-3"
        />
      </div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words sm:text-right">{children}</dd>
    </div>
  );
}
