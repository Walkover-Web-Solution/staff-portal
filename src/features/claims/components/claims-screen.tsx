"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Download, RefreshCw, Search } from "lucide-react";
import { type ComponentProps, useEffect, useState } from "react";
import { toast } from "sonner";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CLAIM_FILTER, CLAIM_STATUS, type ClaimFilter } from "@/constants/claims";
import { DATE_PRESET } from "@/constants/date-presets";
import { QUERY_KEYS } from "@/constants/query-keys";
import { TEST_IDS } from "@/constants/test-ids";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { downloadCsv } from "@/lib/files/download-text";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { messages } from "@/messages";

import { claimsToCsv } from "../export";
import { useClaimsFilters } from "../filters";
import { type ClaimsScope, useClaims, usePeriod } from "../hooks";
import { searchClaims, sortClaims } from "../refine";
import type { Claim } from "../schema";
import { useUpdates } from "../updates";
import { ClaimsList } from "./claims-list";
import { OutboxList } from "./outbox-list";
import { PeriodFilter } from "./period-filter";
import { SpendingChart } from "./spending-chart";
import { StatusFilter } from "./status-filter";
import { UpdatesNotice } from "./updates-notice";

/** How many claims each status choice shows. */
function countByStatus(claims: Claim[]): Record<ClaimFilter, number> {
  const of = (status: ClaimFilter) => claims.filter((claim) => claim.status === status).length;
  return {
    [CLAIM_FILTER.all]: claims.length,
    [CLAIM_STATUS.pending]: of(CLAIM_STATUS.pending),
    [CLAIM_STATUS.approved]: of(CLAIM_STATUS.approved),
    [CLAIM_STATUS.rejected]: of(CLAIM_STATUS.rejected),
  };
}

/** Home: spending, then the claims raised so far in the selected company (P1). What to raise is in the side menu. */
export function ClaimsScreen() {
  return (
    <WorkspaceGate>
      {(scope) => (
        <div className="flex flex-col gap-6">
          {/* Filters are remembered per company and branch, so each gets its own. */}
          <Claims key={`${scope.company}/${scope.branch}`} scope={scope} />
        </div>
      )}
    </WorkspaceGate>
  );
}

function Claims({ scope }: { scope: ClaimsScope }) {
  const queryClient = useQueryClient();
  const online = useOnlineStatus();
  const { filters, setPeriod, setCustom, setStatus, setSort, setSearch } = useClaimsFilters(scope);
  const period = usePeriod(scope.company, filters.period, filters);
  const claims = useClaims(scope, period.range);

  // Giddh can't search or sort this list, so the rest of the period is loaded first.
  const searching = filters.search.trim() !== "";
  const loadsAll = searching || filters.sort !== null;
  const { hasNextPage, isFetching, isError, fetchNextPage } = claims;
  useEffect(() => {
    if (loadsAll && online && hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [loadsAll, online, hasNextPage, isFetching, isError, fetchNextPage]);

  const found = searchClaims(claims.data ?? [], filters.search);
  const shownOf = (list: Claim[]) =>
    sortClaims(
      list.filter(
        (claim) => filters.status === CLAIM_FILTER.all || claim.status === filters.status,
      ),
      filters.sort,
    );
  const visible = shownOf(found);
  const { updates, markSeen } = useUpdates(scope, claims.data);

  /** Saves what the list shows, after loading the rest of the period. */
  const [downloading, setDownloading] = useState(false);
  const download = async () => {
    setDownloading(true);
    let all: Pick<typeof claims, "data" | "hasNextPage" | "isError"> = claims;
    while (all.hasNextPage && !all.isError) all = await fetchNextPage();
    setDownloading(false);
    if (all.isError || !all.data || !period.range) {
      toast.error(messages.claims.downloadFailed);
      return;
    }
    const { from, to } = period.range;
    downloadCsv(
      `requests-${from}-to-${to}.csv`,
      claimsToCsv(shownOf(searchClaims(all.data, filters.search))),
    );
  };

  const refresh = () => {
    period.refreshToday();
    // The company may have been switched in another tab, so read it again too.
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.session });
    if (period.range) void claims.refetch();
  };

  return (
    <>
      <OutboxList scope={scope} />
      <SpendingChart
        claims={period.range ? claims.data : undefined}
        hasMore={claims.hasNextPage}
        period={
          <PeriodFilter
            preset={filters.period}
            custom={filters}
            onPresetChange={setPeriod}
            onCustomChange={setCustom}
          />
        }
      />
      <UpdatesNotice updates={updates} onSeen={markSeen} />
      <section aria-label={messages.home.title}>
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="flex flex-wrap items-center gap-x-2 border-b pr-2 pl-1">
            <StatusFilter
              value={filters.status}
              counts={claims.data && !claims.hasNextPage ? countByStatus(found) : undefined}
              onChange={setStatus}
            />
            <div className="relative ml-auto min-w-0 flex-1 basis-56 py-1 pl-2 sm:max-w-80">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                data-testid={TEST_IDS.claimsSearch}
                aria-label={messages.claims.search}
                title={messages.claims.searchHint}
                placeholder={messages.claims.search}
                autoComplete="off"
                value={filters.search}
                className="min-h-touch pl-9"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Button
              data-testid={TEST_IDS.claimsDownload}
              variant="outline"
              className="min-h-touch"
              disabled={visible.length === 0 || downloading || (claims.hasNextPage && !online)}
              onClick={() => void download()}
            >
              <Download aria-hidden />
              {messages.claims.download}
            </Button>
            <Button
              data-testid={TEST_IDS.claimsRefresh}
              variant="ghost"
              size="icon"
              className="size-touch shrink-0"
              aria-label={messages.claims.refresh}
              disabled={claims.isFetching || !online}
              onClick={refresh}
            >
              <RefreshCw aria-hidden className={claims.isRefetching ? "animate-spin" : undefined} />
            </Button>
          </div>
          {!online && claims.data ? (
            <p
              role="status"
              data-testid={TEST_IDS.savedCopyNotice}
              className="border-b bg-muted px-4 py-2 text-sm"
            >
              {messages.claims.savedCopy}
            </p>
          ) : null}
          <ClaimsBody
            period={period}
            claims={claims}
            visible={visible}
            sort={filters.sort}
            onSort={setSort}
            searching={searching}
            loadsAll={loadsAll && online}
            onRetry={refresh}
          />
        </div>
      </section>
    </>
  );
}

type ClaimsBodyProps = ComponentProps<typeof ClaimsList> & {
  period: ReturnType<typeof usePeriod>;
};

function ClaimsBody({ period, ...list }: ClaimsBodyProps) {
  if (period.loadError) {
    return <ErrorState message={period.loadError.message} onRetry={period.retry} />;
  }
  if (period.problem) return <ErrorState message={period.problem} />;
  // Custom dates not chosen yet: the empty date fields say what to do.
  if (!period.range && period.preset === DATE_PRESET.custom) return null;
  return <ClaimsList {...list} />;
}
