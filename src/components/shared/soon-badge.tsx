import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

/** Marks something that is designed but does not work yet. */
export function SoonBadge({ className }: { className?: string }) {
  return (
    <Badge
      variant="secondary"
      className={cn("bg-status-pending-bg text-status-pending", className)}
    >
      {messages.plannedPage.soon}
    </Badge>
  );
}
