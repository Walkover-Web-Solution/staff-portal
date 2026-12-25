import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import type { PublicSession } from "@/lib/auth/session-schema";
import { messages } from "@/messages";

import { needsBranch } from "../schema";

type WorkspaceBarProps = Pick<PublicSession, "branch"> & {
  company: NonNullable<PublicSession["company"]>;
};

/** Shows whose claims these are, with a way to switch. */
export function WorkspaceBar({ company, branch }: WorkspaceBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-4 py-2">
      <p data-testid={TEST_IDS.currentCompany} className="min-w-0 text-sm break-words">
        <span className="font-medium">{company.name}</span>
        {branch ? <span className="text-foreground/70"> · {branch.name}</span> : null}
      </p>
      <div className="flex flex-wrap gap-1">
        {needsBranch(company) ? (
          <Button asChild variant="ghost" className="min-h-touch">
            <Link href={ROUTES.branches} data-testid={TEST_IDS.switchBranch}>
              {messages.home.switchBranch}
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="ghost" className="min-h-touch">
          <Link href={ROUTES.companies} data-testid={TEST_IDS.switchCompany}>
            {messages.home.switchCompany}
          </Link>
        </Button>
      </div>
    </div>
  );
}
