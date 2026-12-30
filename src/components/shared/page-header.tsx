import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { TEST_IDS } from "@/constants/test-ids";

type PageHeaderProps = {
  title: string;
  /** Said beside the title, such as "Coming soon". */
  badge?: ReactNode;
  /** One plain-language line under the title (every screen has one). */
  hint: ReactNode;
  /** The screen's single primary action, if any. */
  action?: ReactNode;
  /** Where this page was opened from. */
  back?: { href: string; label: string };
};

/**
 * On a phone the action is a full-width bar fixed at the bottom, where a thumb
 * reaches it; on wider screens it sits beside the title.
 */
const ACTION_BAR =
  "fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] *:w-full lg:hidden " +
  "sm:static sm:z-auto sm:shrink-0 sm:border-0 sm:bg-transparent sm:p-0 sm:*:w-auto";

export function PageHeader({ title, badge, hint, action, back }: PageHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-4 pb-4">
      <div className="min-w-0">
        {back ? (
          <Link
            href={back.href}
            data-testid={TEST_IDS.pageBack}
            className="-ml-1 inline-flex min-h-touch items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 data-testid={TEST_IDS.pageTitle} className="text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          {badge}
        </div>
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
