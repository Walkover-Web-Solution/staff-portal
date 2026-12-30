import type { ReactNode } from "react";

import { TEST_IDS } from "@/constants/test-ids";

type EmptyStateProps = {
  title: string;
  hint: string;
  action?: ReactNode;
};

export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <section
      data-testid={TEST_IDS.emptyState}
      aria-label={title}
      className="flex flex-col items-center gap-2 rounded-lg border border-dashed bg-card px-6 py-12 text-center"
    >
      <h2 className="text-base font-medium">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </section>
  );
}
