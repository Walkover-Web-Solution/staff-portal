import { getBrandConfig } from "@/config/brand";
import { cn } from "@/lib/utils";

/**
 * The brand's mark, from BrandConfig so a white-label tenant shows its own (D6).
 * It always sits beside the app name or a page title, so it carries no text of its own.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    // A small fixed mark from our own files; next/image would add nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={getBrandConfig().logoSrc}
      alt=""
      aria-hidden
      className={cn("size-7 shrink-0 rounded-md", className)}
    />
  );
}
