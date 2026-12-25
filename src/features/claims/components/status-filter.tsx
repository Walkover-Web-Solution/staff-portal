"use client";

import { Button } from "@/components/ui/button";
import { CLAIM_FILTER, type ClaimFilter } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { messages } from "@/messages";

type StatusFilterProps = { value: ClaimFilter; onChange: (value: ClaimFilter) => void };

/** One tap filters the list. Left and right arrows move between the choices. */
export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div
      role="group"
      aria-label={messages.claims.filterLabel}
      className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 py-1"
      onKeyDown={rovingKeyDown("horizontal")}
    >
      {Object.values(CLAIM_FILTER).map((filter) => (
        <Button
          key={filter}
          {...ROVING_ITEM}
          data-testid={TEST_IDS.claimsFilter(filter)}
          variant={filter === value ? "default" : "outline"}
          aria-pressed={filter === value}
          className="min-h-touch shrink-0"
          onClick={() => onChange(filter)}
        >
          {messages.claims.filters[filter]}
        </Button>
      ))}
    </div>
  );
}
