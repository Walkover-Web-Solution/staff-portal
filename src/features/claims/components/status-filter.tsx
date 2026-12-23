"use client";

import { Button } from "@/components/ui/button";
import { CLAIM_FILTER, type ClaimFilter } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

type StatusFilterProps = { value: ClaimFilter; onChange: (value: ClaimFilter) => void };

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div role="group" aria-label={messages.claims.filterLabel} className="flex flex-wrap gap-2">
      {Object.values(CLAIM_FILTER).map((filter) => (
        <Button
          key={filter}
          data-testid={TEST_IDS.claimsFilter(filter)}
          variant={filter === value ? "default" : "outline"}
          aria-pressed={filter === value}
          className="min-h-touch"
          onClick={() => onChange(filter)}
        >
          {messages.claims.filters[filter]}
        </Button>
      ))}
    </div>
  );
}
