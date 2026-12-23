"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { SelectionList } from "@/components/shared/selection-list";
import { messages } from "@/messages";

import { useBranches, useSelectBranch, useSession } from "../hooks";

export function BranchPicker() {
  const session = useSession();
  const branches = useBranches(session.data?.company?.uniqueName);
  const select = useSelectBranch();

  const error = session.error ?? branches.error;
  if (error) {
    const retry = () => void (session.isError ? session.refetch() : branches.refetch());
    return <ErrorState message={error.message} onRetry={retry} />;
  }
  if (!branches.data) return <LoadingState />;
  if (branches.data.length === 0) {
    return <EmptyState title={messages.branches.emptyTitle} hint={messages.branches.emptyHint} />;
  }
  return (
    <SelectionList
      label={messages.branches.title}
      items={branches.data}
      currentId={session.data?.branch?.uniqueName}
      disabled={select.isPending}
      onSelect={(uniqueName) => select.mutate(uniqueName)}
    />
  );
}
