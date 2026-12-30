"use client";

import { TEST_IDS } from "@/constants/test-ids";
import { useHydrated } from "@/lib/use-hydrated";

import { useSession } from "../hooks";

/** The company and branch everything on the page belongs to. */
export function WorkspaceName() {
  const hydrated = useHydrated();
  // The page asks for the session; this only shows it.
  const { data: session } = useSession({ enabled: false });
  const company = hydrated ? session?.company : undefined;
  // The line keeps its height while the name is on its way.
  if (!company) return <span aria-hidden>&nbsp;</span>;
  return (
    <span data-testid={TEST_IDS.currentCompany} className="break-words">
      {[company.name, session?.branch?.name].filter(Boolean).join(", ")}
    </span>
  );
}
