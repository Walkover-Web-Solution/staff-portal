import type { ReactNode } from "react";

import { TEST_IDS } from "@/constants/test-ids";

type PageHeaderProps = {
  title: string;
  /** One plain-language line under the title (every screen has one). */
  hint: string;
  /** The screen's single primary action, if any. */
  action?: ReactNode;
};

/**
 * On a phone the action is a full-width bar fixed at the bottom, where a thumb
 * reaches it; on wider screens it sits beside the title.
 */
const ACTION_BAR =
  "fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] *:w-full " +
  "sm:static sm:z-auto sm:shrink-0 sm:border-0 sm:bg-transparent sm:p-0 sm:*:w-auto";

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
      {action ? (
        <div data-testid={TEST_IDS.primaryActionBar} className={ACTION_BAR}>
          {action}
        </div>
      ) : null}
    </header>
  );
}
