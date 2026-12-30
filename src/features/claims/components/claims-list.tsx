"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { isWaitingForNetwork } from "@/components/shared/query-gate";
import { Button } from "@/components/ui/button";
import type { ClaimSort } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown } from "@/lib/keyboard/roving";
import { messages } from "@/messages";

import type { useClaims } from "../hooks";
import type { Claim } from "../schema";
import { ClaimColumns } from "./claim-columns";
import { ClaimRow } from "./claim-row";

type ClaimsListProps = {
  claims: ReturnType<typeof useClaims>;
  /** The claims to show, already filtered and in order. */
  visible: Claim[];
  sort: ClaimSort | null;
  onSort: (sort: ClaimSort | null) => void;
  searching: boolean;
  /** The rest of the period is loaded by itself, so there is nothing to press. */
  loadsAll: boolean;
  onRetry: () => void;
};

/** The list with its headings, or why there is nothing to list. */
export function ClaimsList({
  claims,
  visible,
  sort,
  onSort,
  searching,
  loadsAll,
  onRetry,
}: ClaimsListProps) {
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

  const loadingRest = loadsAll && claims.hasNextPage && !claims.isError;
  const emptyHint = claims.hasNextPage ? messages.claims.emptyMoreHint : messages.claims.emptyHint;
  return (
    <div className="flex flex-col gap-4">
      {visible.length > 0 ? (
        <div>
          <ClaimColumns sort={sort} onSort={onSort} />
          <ul
            data-testid={TEST_IDS.claimsList}
            className="divide-y"
            onKeyDown={rovingKeyDown("vertical")}
          >
            {visible.map((claim) => (
              <ClaimRow key={claim.uniqueName} claim={claim} />
            ))}
          </ul>
        </div>
      ) : loadingRest ? null : (
        <EmptyState
          title={searching ? messages.claims.noMatchTitle : messages.claims.emptyTitle}
          hint={searching ? messages.claims.noMatchHint : emptyHint}
        />
      )}
      {loadingRest ? (
        <p role="status" className="px-5 py-4 text-sm text-muted-foreground">
          {messages.claims.loadingRest}
        </p>
      ) : null}
      {claims.isError ? <ErrorState message={claims.error.message} onRetry={onRetry} /> : null}
      {claims.hasNextPage && !loadsAll && !claims.isError ? (
        <Button
          data-testid={TEST_IDS.claimsLoadMore}
          variant="outline"
          className="mx-4 mb-4 min-h-touch"
          disabled={claims.isFetching}
          onClick={() => void claims.fetchNextPage()}
        >
          {claims.isFetchingNextPage ? messages.common.loading : messages.claims.loadMore}
        </Button>
      ) : null}
    </div>
  );
}
