import type { ClaimStatus } from "@/constants/claims";
import { cn } from "@/lib/utils";

const STATUS_CLASS: Record<ClaimStatus, string> = {
  pending: "bg-status-pending-bg text-status-pending",
  approved: "bg-status-approved-bg text-status-approved",
  rejected: "bg-status-rejected-bg text-status-rejected",
};

/** Colour plus text, never colour alone (WCAG 1.4.1). */
export function StatusBadge({ status, label }: { status: ClaimStatus; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
        STATUS_CLASS[status],
      )}
    >
      {label}
    </span>
  );
}
