"use client";

import Link from "next/link";
import { type UseFormReturn, useWatch } from "react-hook-form";

import type { ClaimType } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { formatAmount } from "@/lib/formatters/currency";
import { formatDisplayDate, fromApiDate, fromInputDate } from "@/lib/formatters/date";
import { formatMessage, messages } from "@/messages";

import { useClaimsNear } from "../create-hooks";
import { type ClaimForm, totalOf } from "../create-schema";
import type { Workspace } from "../schema";
import { findSimilar } from "../similar";

type SimilarNoticeProps = {
  form: UseFormReturn<ClaimForm>;
  scope: Workspace;
  type: ClaimType;
  replaces?: string;
};

/** Warns, before sending, that the same amount was already claimed around this date. It never blocks. */
export function SimilarNotice({ form, scope, type, replaces }: SimilarNoticeProps) {
  const [date, items] = useWatch({ control: form.control, name: ["date", "items"] });
  const { data } = useClaimsNear(scope, fromInputDate(date));
  const claim = findSimilar(data ?? [], { type, total: totalOf(items), replaces });
  if (!claim) return null;
  const day = fromApiDate(claim.date);
  return (
    <div
      role="status"
      data-testid={TEST_IDS.similarNotice}
      className="rounded-lg bg-status-pending-bg px-4 py-3 text-sm text-status-pending"
    >
      <p className="font-medium">{messages.similar.title}</p>
      <p>
        {formatMessage(messages.similar.body, {
          account: claim.accountName,
          amount: formatAmount(claim.amount, claim.currencySymbol),
          date: day ? formatDisplayDate(day) : claim.date,
        })}{" "}
        <Link href={ROUTES.claim(claim.uniqueName)} className="font-medium underline">
          {messages.similar.view}
        </Link>
      </p>
    </div>
  );
}
