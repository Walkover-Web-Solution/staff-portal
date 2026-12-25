"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { QueryGate } from "@/components/shared/query-gate";
import { SelectionList } from "@/components/shared/selection-list";
import { ROUTES } from "@/constants/routes";
import { useHydrated } from "@/lib/use-hydrated";
import { messages } from "@/messages";

import { useBranches, useSelectBranch, useSession } from "../hooks";

export function BranchPicker() {
  const hydrated = useHydrated();
  const router = useRouter();
  const session = useSession();
  const company = session.data?.company?.uniqueName;
  const branches = useBranches(company);
  const select = useSelectBranch();
  // A branch belongs to a company, so one is chosen first.
  const noCompany = Boolean(session.data) && !company;
  useEffect(() => {
    if (noCompany) router.replace(ROUTES.companies);
  }, [noCompany, router]);

  if (!hydrated || noCompany) return <LoadingState />;
  if (!session.data && session.isError) {
    return <ErrorState message={session.error.message} onRetry={() => void session.refetch()} />;
  }
  return (
    <QueryGate query={branches}>
      {(items) =>
        items.length === 0 ? (
          <EmptyState title={messages.branches.emptyTitle} hint={messages.branches.emptyHint} />
        ) : (
          <SelectionList
            label={messages.branches.title}
            items={items}
            currentId={session.data?.branch?.uniqueName}
            disabled={select.isPending}
            onSelect={(uniqueName) => select.mutate(uniqueName)}
            text={messages.branches}
          />
        )
      }
    </QueryGate>
  );
}
