import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** The browser's own select: the easiest picker on a phone, and accessible as it is. */
export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "min-h-touch w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  );
}
