"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import type { ClaimFilter } from "@/constants/claims";
import { DATE_PRESET } from "@/constants/date-presets";
import { QUERY_KEYS } from "@/constants/query-keys";
import { TEST_IDS } from "@/constants/test-ids";
import { WorkspaceBar } from "@/features/companies/components/workspace-bar";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { useSession } from "@/features/companies/hooks";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { messages } from "@/messages";

import { useClaimsFilters } from "../filters";
import { type ClaimsScope, useClaims, usePeriod } from "../hooks";
import { ClaimsList } from "./claims-list";
import { OutboxList } from "./outbox-list";
import { PeriodFilter } from "./period-filter";
import { SpendingChart } from "./spending-chart";
import { StatusFilter } from "./status-filter";

/** Home: the signed-in user's claims in the selected company (P1). */
export function ClaimsScreen() {
  return (
    <WorkspaceGate>
      {(scope) => (
        <div className="flex flex-col gap-4">
          <CurrentWorkspace />
          {/* Filters are remembered per company and branch, so each gets its own. */}
          <Claims key={`${scope.company}/${scope.branch}`} scope={scope} />
        </div>
      )}
    </WorkspaceGate>
  );
}

function CurrentWorkspace() {
  const { data: session } = useSession();
  return session?.company ? (
    <WorkspaceBar company={session.company} branch={session.branch} />
  ) : null;
}

function Claims({ scope }: { scope: ClaimsScope }) {
  const queryClient = useQueryClient();
  const online = useOnlineStatus();
  const { filters, setPeriod, setCustom, setStatus } = useClaimsFilters(scope);
  const period = usePeriod(scope.company, filters.period, filters);
  const claims = useClaims(scope, period.range);

  const refresh = () => {
    period.refreshToday();
    // The company may have been switched in another tab, so read it again too.
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.session });
    if (period.range) void claims.refetch();
  };

  return (
    <>
      <OutboxList scope={scope} />
      <PeriodFilter
        preset={filters.period}
        custom={filters}
        onPresetChange={setPeriod}
        onCustomChange={setCustom}
      />
      {period.range && claims.data ? (
        <SpendingChart claims={claims.data} hasMore={claims.hasNextPage} />
      ) : null}
      <div className="flex items-start justify-between gap-2">
        <StatusFilter value={filters.status} onChange={setStatus} />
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
          className="rounded-lg bg-muted px-4 py-2 text-sm"
        >
          {messages.claims.savedCopy}
        </p>
      ) : null}
      <ClaimsBody period={period} claims={claims} filter={filters.status} onRetry={refresh} />
    </>
  );
}

type ClaimsBodyProps = {
  period: ReturnType<typeof usePeriod>;
  claims: ReturnType<typeof useClaims>;
  filter: ClaimFilter;
  onRetry: () => void;
};

function ClaimsBody({ period, claims, filter, onRetry }: ClaimsBodyProps) {
  if (period.loadError) {
    return <ErrorState message={period.loadError.message} onRetry={period.retry} />;
  }
  if (period.problem) return <ErrorState message={period.problem} />;
  // Custom dates not chosen yet: the empty date fields say what to do.
  if (!period.range && period.preset === DATE_PRESET.custom) return null;
  return <ClaimsList claims={claims} filter={filter} onRetry={onRetry} />;
}
