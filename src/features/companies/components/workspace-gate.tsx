"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { ROUTES } from "@/constants/routes";
import { useQueriesRestored } from "@/lib/api/use-queries-restored";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { useHydrated } from "@/lib/use-hydrated";
import { messages } from "@/messages";

import { useSession } from "../hooks";
import { needsBranch } from "../schema";

export type Workspace = { company: string; branch: string };

/**
 * Waits for the selected company and branch, then renders the screen for them.
 * Pages are plain shells with no private data, so this check runs in the
 * browser: every data call is still checked on the server (D15).
 */
export function WorkspaceGate({ children }: { children: (workspace: Workspace) => ReactNode }) {
  const hydrated = useHydrated();
  const online = useOnlineStatus();
  const restored = useQueriesRestored();
  const router = useRouter();
  const session = useSession();
  const { company, branch } = session.data ?? {};
  const missing = !session.data
    ? null
    : !company
      ? ROUTES.companies
      : needsBranch(company) && !branch
        ? ROUTES.branches
        : null;
  useEffect(() => {
    if (missing) router.replace(missing);
  }, [missing, router]);

  if (!hydrated || (!session.data && !restored)) return <LoadingState />;
  if (!session.data && session.isError) {
    return <ErrorState message={session.error.message} onRetry={() => void session.refetch()} />;
  }
  if (!session.data && !online) {
    return (
      <EmptyState
        title={messages.offline.nothingSavedTitle}
        hint={messages.offline.nothingSavedHint}
      />
    );
  }
  if (!company || missing) return <LoadingState />;
  return <>{children({ company: company.uniqueName, branch: branch?.uniqueName ?? "" })}</>;
}
