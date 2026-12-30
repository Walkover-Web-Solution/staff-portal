"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import {
  CLAIM_SORT,
  type ClaimSort,
  nextSort,
  SORT_COLUMN,
  SORT_DIRECTION,
} from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

/** One set of columns for the headings and every row, on a wide screen. */
export const COLUMNS =
  "lg:grid lg:grid-cols-[minmax(0,2fr)_5rem_minmax(0,1.2fr)_7rem_7.5rem_minmax(0,1.6fr)] lg:gap-4";

const ICON = {
  [SORT_DIRECTION.ascending]: ArrowUp,
  [SORT_DIRECTION.descending]: ArrowDown,
} as const;

type ClaimColumnsProps = {
  sort: ClaimSort | null;
  onSort: (sort: ClaimSort | null) => void;
};

/** The column headings. Pressing one sorts the list by it. */
export function ClaimColumns({ sort, onSort }: ClaimColumnsProps) {
  const text = messages.claims;
  const active = sort ? CLAIM_SORT[sort] : null;
  return (
    <div
      role="group"
      aria-label={text.sortLabel}
      className={cn("hidden border-b px-5 text-sm", COLUMNS)}
      onKeyDown={rovingKeyDown("horizontal")}
    >
      {Object.values(SORT_COLUMN).map((column) => {
        const direction = active?.column === column ? active.direction : null;
        const Icon = direction ? ICON[direction] : ChevronsUpDown;
        return (
          <button
            key={column}
            type="button"
            {...ROVING_ITEM}
            data-testid={TEST_IDS.claimsSort(column)}
            aria-pressed={direction !== null}
            className={cn(
              "flex min-h-touch min-w-0 items-center gap-1 text-left hover:text-foreground",
              direction ? "font-medium text-foreground" : "text-muted-foreground",
              column === SORT_COLUMN.amount && "justify-end text-right",
            )}
            onClick={() => onSort(nextSort(column, sort))}
          >
            {text.columns[column]}
            <Icon aria-hidden className={cn("size-3.5 shrink-0", !direction && "opacity-60")} />
            {direction ? <span className="sr-only">{text.sorted[direction]}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
