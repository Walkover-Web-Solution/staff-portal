import { getBrandConfig } from "@/config/brand";
import { cn } from "@/lib/utils";

/**
 * The brand's name as it is drawn in its own logo, from BrandConfig (D6). The
 * file is used as a mask, so it takes the text colour around it in every theme.
 */
export function BrandWordmark({ className }: { className?: string }) {
  const { brandName, wordmark } = getBrandConfig();
  const mask = `url(${wordmark.src}) center / contain no-repeat`;
  return (
    <span
      role="img"
      aria-label={brandName}
      style={{ mask, WebkitMask: mask, aspectRatio: wordmark.ratio }}
      className={cn("inline-block h-5 shrink-0 bg-current", className)}
    />
  );
}
