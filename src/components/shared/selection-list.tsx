"use client";

import { ChevronRight } from "lucide-react";

import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

export type SelectionItem = { uniqueName: string; name: string };

type SelectionListProps = {
  /** Names the list for screen readers. */
  label: string;
  items: SelectionItem[];
  currentId?: string;
  /** Disables the list while a choice is being saved. */
  disabled?: boolean;
  onSelect: (uniqueName: string) => void;
};

/** Tap one row to choose it: companies and branches. */
export function SelectionList({
  label,
  items,
  currentId,
  disabled = false,
  onSelect,
}: SelectionListProps) {
  return (
    <ul
      aria-label={label}
      data-testid={TEST_IDS.selectionList}
      className="divide-y rounded-lg border"
    >
      {items.map(({ uniqueName, name }) => {
        const isCurrent = uniqueName === currentId;
        return (
          <li key={uniqueName}>
            <button
              type="button"
              data-testid={TEST_IDS.selectionItem}
              aria-current={isCurrent ? "true" : undefined}
              disabled={disabled}
              onClick={() => onSelect(uniqueName)}
              className="flex min-h-touch w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
            >
              <span className="min-w-0 flex-1 font-medium break-words">{name}</span>
              {isCurrent ? (
                <span className="text-sm text-muted-foreground">{messages.companies.current}</span>
              ) : null}
              <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
