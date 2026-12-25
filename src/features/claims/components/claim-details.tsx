"use client";

import { Copy } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useId } from "react";

import { AmountText } from "@/components/shared/amount-text";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { CLAIM_STATUS } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { URL_PARAM } from "@/constants/url-params";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { useQueriesRestored } from "@/lib/api/use-queries-restored";
import { formatDisplayDate, fromApiDate } from "@/lib/formatters/date";
import { useCopy } from "@/lib/use-copy";
import { messages } from "@/messages";

import { useCachedClaim } from "../create-hooks";
import type { Workspace } from "../schema";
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
  const restored = useQueriesRestored();
  if (!claim && !restored) return <LoadingState />;
  if (!claim) {
    return (
      <EmptyState title={text.notLoadedTitle} hint={text.notLoadedHint} action={backToClaims} />
    );
  }
  const date = fromApiDate(claim.date);

  return (
    <div data-testid={TEST_IDS.claimDetails} className="flex flex-col gap-6">
      <dl className="divide-y rounded-lg border">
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
        {claim.status ? (
          <Row label={text.status}>
            <StatusBadge status={claim.status} label={messages.claims.filters[claim.status]} />
          </Row>
        ) : null}
        {claim.status === CLAIM_STATUS.rejected && claim.statusMessage ? (
          <Row label={text.rejectedReason}>{claim.statusMessage}</Row>
        ) : null}
        {claim.type ? <Row label={text.type}>{messages.claims.types[claim.type]}</Row> : null}
        <Row label={text.date}>{date ? formatDisplayDate(date) : claim.date}</Row>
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
      <div>{backToClaims}</div>
    </div>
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
