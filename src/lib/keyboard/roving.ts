import type { KeyboardEvent } from "react";

/** Marks an element as a stop for the arrow keys inside a `rovingKeyDown` container. */
export const ROVING_ITEM = { "data-roving": "" } as const;
const SELECTOR = "[data-roving]:not([disabled])";

type Direction = "vertical" | "horizontal" | "both";

const STEP: Record<Direction, Record<string, number>> = {
  vertical: { ArrowDown: 1, ArrowUp: -1 },
  horizontal: { ArrowRight: 1, ArrowLeft: -1 },
  both: { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 },
};

/**
 * Arrow keys move between the marked items of a list, Home and End jump to
 * its ends. Tab, Shift+Tab, Enter and Space keep working as the browser does
 * them, so nothing has to be learned. Space also opens a link, like a button.
 */
export function rovingKeyDown(direction: Direction) {
  return (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>(SELECTOR)];
    const index = items.findIndex((item) => item === target || item.contains(target));
    if (index === -1) return;
    // Typing fields keep their own keys.
    if (target instanceof HTMLInputElement && !["checkbox", "radio"].includes(target.type)) return;
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;

    if (event.key === " " && target instanceof HTMLAnchorElement) {
      event.preventDefault();
      target.click();
      return;
    }
    const step = STEP[direction][event.key];
    const next =
      event.key === "Home"
        ? items[0]
        : event.key === "End"
          ? items.at(-1)
          : step
            ? items[index + step]
            : undefined;
    if (!next) return;
    event.preventDefault();
    next.focus();
  };
}
