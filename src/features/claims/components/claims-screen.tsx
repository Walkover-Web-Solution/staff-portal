"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { CLAIM_FILTER, type ClaimFilter } from "@/constants/claims";
import { DATE_PRESET } from "@/constants/date-presets";
import { QUERY_KEYS } from "@/constants/query-keys";
import { TEST_IDS } from "@/constants/test-ids";
import { WorkspaceBar } from "@/features/companies/components/workspace-bar";
import { useSession } from "@/features/companies/hooks";
import { messages } from "@/messages";

import { type ClaimsScope, useClaims, usePeriod } from "../hooks";
import { ClaimsList } from "./claims-list";
import { PeriodFilter } from "./period-filter";
import { StatusFilter } from "./status-filter";

/** Home: the signed-in user's claims in the selected company (P1). */
export function ClaimsScreen() {
  const session = useSession();
  if (session.isError) {
    return <ErrorState message={session.error.message} onRetry={() => void session.refetch()} />;
  }
  const { company, branch } = session.data ?? {};
  if (!company) return <LoadingState />;
  return (
    <div className="flex flex-col gap-4">
      <WorkspaceBar company={company} branch={branch} />
      <Claims scope={{ company: company.uniqueName, branch: branch?.uniqueName ?? "" }} />
    </div>
  );
}

function Claims({ scope }: { scope: ClaimsScope }) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ClaimFilter>(CLAIM_FILTER.all);
  const period = usePeriod(scope.company);
  const claims = useClaims(scope, period.range);

  const refresh = () => {
    period.refreshToday();
    // The company may have been switched in another tab, so read it again too.
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.session });
    if (period.range) void claims.refetch();
  };

  return (
    <>
      <PeriodFilter
        preset={period.preset}
        onPresetChange={period.setPreset}
        onCustomChange={period.setCustom}
      />
      <div className="flex items-start justify-between gap-2">
        <StatusFilter value={filter} onChange={setFilter} />
        <Button
          data-testid={TEST_IDS.claimsRefresh}
          variant="ghost"
          size="icon"
          className="size-touch shrink-0"
          aria-label={messages.claims.refresh}
          disabled={claims.isFetching}
          onClick={refresh}
        >
          <RefreshCw aria-hidden className={claims.isRefetching ? "animate-spin" : undefined} />
        </Button>
      </div>
      <ClaimsBody period={period} claims={claims} filter={filter} onRetry={refresh} />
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
