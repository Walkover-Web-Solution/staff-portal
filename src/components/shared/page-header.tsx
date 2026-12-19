import type { ReactNode } from "react";

import { TEST_IDS } from "@/constants/test-ids";

type PageHeaderProps = {
  title: string;
  /** One plain-language line under the title (every screen has one). */
  hint: string;
  /** The screen's single primary action, if any. */
  action?: ReactNode;
};

export function PageHeader({ title, hint, action }: PageHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-4 pb-4">
      <div className="min-w-0">
        <h1 data-testid={TEST_IDS.pageTitle} className="text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        <p data-testid={TEST_IDS.pageHint} className="mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
