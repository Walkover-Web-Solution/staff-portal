import { Skeleton } from "@/components/ui/skeleton";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

const DEFAULT_ROWS = 3;

/** Placeholder rows for lists and details while data loads. */
export function LoadingState({ rows = DEFAULT_ROWS }: { rows?: number }) {
  return (
    <div
      data-testid={TEST_IDS.loadingState}
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3"
    >
      <span className="sr-only">{messages.common.loading}</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </div>
  );
}
