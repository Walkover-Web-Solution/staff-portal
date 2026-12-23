"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { SelectionList } from "@/components/shared/selection-list";
import { messages } from "@/messages";

import { useCompanies, useSelectCompany, useSession } from "../hooks";

export function CompanyPicker() {
  const session = useSession();
  const companies = useCompanies();
  const select = useSelectCompany();

  if (companies.isPending) return <LoadingState />;
  if (companies.isError) {
    return (
      <ErrorState message={companies.error.message} onRetry={() => void companies.refetch()} />
    );
  }
  if (companies.data.length === 0) {
    return <EmptyState title={messages.companies.emptyTitle} hint={messages.companies.emptyHint} />;
  }
  return (
    <SelectionList
      label={messages.companies.title}
      items={companies.data}
      currentId={session.data?.company?.uniqueName}
      disabled={select.isPending}
      onSelect={(uniqueName) => select.mutate(uniqueName)}
    />
  );
}
