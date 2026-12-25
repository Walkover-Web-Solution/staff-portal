"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { isWaitingForNetwork } from "@/components/shared/query-gate";
import { Button } from "@/components/ui/button";
import { CLAIM_FILTER, type ClaimFilter } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown } from "@/lib/keyboard/roving";
import { messages } from "@/messages";

import type { useClaims } from "../hooks";
import { ClaimRow } from "./claim-row";

type ClaimsListProps = {
  claims: ReturnType<typeof useClaims>;
  filter: ClaimFilter;
  onRetry: () => void;
};

/** Claims loaded so far, filtered by status in the browser as the mobile app does. */
export function ClaimsList({ claims, filter, onRetry }: ClaimsListProps) {
  if (isWaitingForNetwork(claims)) {
    return (
      <EmptyState
        title={messages.offline.nothingSavedTitle}
        hint={messages.offline.nothingSavedHint}
      />
    );
  }
  if (claims.isPending) return <LoadingState />;
  if (!claims.data) return <ErrorState message={claims.error?.message} onRetry={onRetry} />;

  const visible = claims.data.filter(
    (claim) => filter === CLAIM_FILTER.all || claim.status === filter,
  );
  return (
    <div className="flex flex-col gap-4">
      {visible.length > 0 ? (
        <ul
          data-testid={TEST_IDS.claimsList}
          className="divide-y rounded-lg border"
          onKeyDown={rovingKeyDown("vertical")}
        >
          {visible.map((claim) => (
            <ClaimRow key={claim.uniqueName} claim={claim} />
          ))}
        </ul>
      ) : (
        <EmptyState
          title={messages.claims.emptyTitle}
          hint={claims.hasNextPage ? messages.claims.emptyMoreHint : messages.claims.emptyHint}
        />
      )}
      {claims.isError ? <ErrorState message={claims.error.message} onRetry={onRetry} /> : null}
      {claims.hasNextPage && !claims.isError ? (
        <Button
          data-testid={TEST_IDS.claimsLoadMore}
          variant="outline"
          className="min-h-touch"
          disabled={claims.isFetching}
          onClick={() => void claims.fetchNextPage()}
        >
          {claims.isFetchingNextPage ? messages.common.loading : messages.claims.loadMore}
        </Button>
      ) : null}
    </div>
  );
}
