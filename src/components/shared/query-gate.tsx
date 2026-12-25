"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { messages } from "@/messages";

/** True when a list was never loaded on this device and there is no connection to load it. */
export const isWaitingForNetwork = (query: { isPending: boolean; fetchStatus: string }) =>
  query.isPending && query.fetchStatus === "paused";

type QueryGateProps<T> = {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
};

/**
 * The three states every loaded list shares: loading, could not load, and
 * "offline with nothing saved". Saved data is shown even when a refresh fails.
 */
export function QueryGate<T>({ query, children }: QueryGateProps<T>) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (isWaitingForNetwork(query)) {
    return (
      <EmptyState
        title={messages.offline.nothingSavedTitle}
        hint={messages.offline.nothingSavedHint}
      />
    );
  }
  if (query.isError) {
    return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  }
  return <LoadingState />;
}
