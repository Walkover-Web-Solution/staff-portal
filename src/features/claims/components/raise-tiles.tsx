"use client";

import Link from "next/link";

import { SoonBadge } from "@/components/shared/soon-badge";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { RAISE_OPTIONS } from "@/features/navigation/raise-options";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

import { useClaimToOpen } from "../draft";
import type { Workspace } from "../schema";

/** What to raise, with a line about each. On a phone the list's main button opens this. */
export function RaiseScreen() {
  return <WorkspaceGate>{(scope) => <RaiseTiles scope={scope} />}</WorkspaceGate>;
}

function RaiseTiles({ scope }: { scope: Workspace }) {
  const { type, hasDraft } = useClaimToOpen(scope);
  return (
    <ul
      aria-label={messages.claimType.title}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border"
    >
      {RAISE_OPTIONS.map(({ name, hint, icon: Icon, planned }) => (
        <li key={name} className="bg-card">
          <Link
            href={planned ? ROUTES.planned(planned) : ROUTES.newClaim(type)}
            data-testid={planned ? TEST_IDS.plannedLink(planned) : TEST_IDS.raiseTile}
            className="flex h-full flex-col items-start gap-1 p-4 hover:bg-accent focus-visible:-outline-offset-2 sm:p-5"
          >
            <Icon
              aria-hidden
              className={cn("mb-2 size-7", !planned && "text-primary")}
              strokeWidth={1.6}
            />
            <span className="text-lg leading-snug font-semibold">{name}</span>
            <span className="text-sm text-muted-foreground">{hint}</span>
            {planned ? <SoonBadge className="mt-1" /> : null}
            {!planned && hasDraft ? (
              <span className="mt-1 text-sm font-medium text-primary">
                {messages.home.continueDraft}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
