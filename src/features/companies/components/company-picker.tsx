"use client";

import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import { QueryGate } from "@/components/shared/query-gate";
import { SelectionList } from "@/components/shared/selection-list";
import { useHydrated } from "@/lib/use-hydrated";
import { messages } from "@/messages";

import { useCompanies, useSelectCompany, useSession } from "../hooks";

export function CompanyPicker() {
  const hydrated = useHydrated();
  const session = useSession();
  const companies = useCompanies();
  const select = useSelectCompany();

  if (!hydrated) return <LoadingState />;
  return (
    <QueryGate query={companies}>
      {(items) =>
        items.length === 0 ? (
          <EmptyState title={messages.companies.emptyTitle} hint={messages.companies.emptyHint} />
        ) : (
          <SelectionList
            label={messages.companies.title}
            items={items}
            icon={Building2}
            currentId={session.data?.company?.uniqueName}
            disabled={select.isPending}
            onSelect={(uniqueName) => select.mutate(uniqueName)}
            text={messages.companies}
          />
        )
      }
    </QueryGate>
  );
}
