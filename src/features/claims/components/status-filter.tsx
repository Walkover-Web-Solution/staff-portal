"use client";

import { Button } from "@/components/ui/button";
import { CLAIM_FILTER, type ClaimFilter } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { messages } from "@/messages";

type StatusFilterProps = {
  value: ClaimFilter;
  /** How many claims each choice shows. Left out while more claims are not loaded yet. */
  counts?: Record<ClaimFilter, number>;
  onChange: (value: ClaimFilter) => void;
};

/** One tap filters the list. Left and right arrows move between the choices. */
export function StatusFilter({ value, counts, onChange }: StatusFilterProps) {
  return (
    <div
      role="group"
      aria-label={messages.claims.filterLabel}
      className="flex min-w-0 gap-1 overflow-x-auto px-1 sm:gap-3"
      onKeyDown={rovingKeyDown("horizontal")}
    >
      {Object.values(CLAIM_FILTER).map((filter) => (
        <Button
          key={filter}
          {...ROVING_ITEM}
          data-testid={TEST_IDS.claimsFilter(filter)}
          variant="ghost"
          aria-pressed={filter === value}
          className="h-13 shrink-0 rounded-none border-0 border-b-3 text-muted-foreground aria-pressed:border-primary aria-pressed:text-primary"
          onClick={() => onChange(filter)}
        >
          {messages.claims.filters[filter]}{" "}
          {counts ? <span className="font-normal">({counts[filter]})</span> : null}
        </Button>
      ))}
    </div>
  );
}
