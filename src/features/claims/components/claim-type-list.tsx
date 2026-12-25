"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { CLAIM_TYPE } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { messages } from "@/messages";

const HINTS = {
  expense: messages.claimType.expenseHint,
  income: messages.claimType.incomeHint,
} as const;

/** Expense or income (F6). Each choice opens its form. */
export function ClaimTypeList() {
  return (
    <ul
      aria-label={messages.claimType.title}
      className="divide-y rounded-lg border"
      onKeyDown={rovingKeyDown("vertical")}
    >
      {Object.values(CLAIM_TYPE).map((type) => (
        <li key={type}>
          <Link
            href={ROUTES.newClaim(type)}
            {...ROVING_ITEM}
            data-testid={TEST_IDS.claimType(type)}
            className="flex min-h-touch items-center gap-3 px-4 py-3 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{messages.claims.types[type]}</span>
              <span className="block text-sm text-muted-foreground">{HINTS[type]}</span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
