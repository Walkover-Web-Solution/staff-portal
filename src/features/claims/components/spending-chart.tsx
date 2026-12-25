import { useId } from "react";

import { AmountText } from "@/components/shared/amount-text";
import { CLAIM_STATUS, CLAIM_TYPE, type ClaimStatus } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import type { Claim } from "../schema";

const RADIUS = 40;
const STROKE = 14;
const SIZE = 100;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Space between two slices, in the same units as the circle. */
const GAP = 2;
const PERCENT = 100;

/** Slice order, and colour as stroke and legend swatch. The legend names each one in words. */
const SLICES: readonly { status: ClaimStatus; stroke: string; swatch: string }[] = [
  { status: CLAIM_STATUS.approved, stroke: "stroke-chart-approved", swatch: "bg-chart-approved" },
  { status: CLAIM_STATUS.pending, stroke: "stroke-chart-pending", swatch: "bg-chart-pending" },
  { status: CLAIM_STATUS.rejected, stroke: "stroke-chart-rejected", swatch: "bg-chart-rejected" },
];

/** Spending by status. Income is left out, as in the mobile app. */
export function spendingByStatus(claims: Claim[]) {
  const amounts: Record<ClaimStatus, number> = { approved: 0, pending: 0, rejected: 0 };
  for (const claim of claims) {
    if (claim.type === CLAIM_TYPE.expense && claim.status) amounts[claim.status] += claim.amount;
  }
  const total = amounts.approved + amounts.pending + amounts.rejected;
  return { amounts, total };
}

/** Each slice's length along the ring and where it starts. */
function arcs(amounts: Record<ClaimStatus, number>, total: number) {
  type Arc = (typeof SLICES)[number] & { length: number; offset: number };
  return SLICES.filter(({ status }) => amounts[status] > 0).reduce<Arc[]>((list, slice) => {
    const previous = list.at(-1);
    const offset = previous ? previous.offset + previous.length : 0;
    return [...list, { ...slice, length: (amounts[slice.status] / total) * CIRCUMFERENCE, offset }];
  }, []);
}

type SpendingChartProps = { claims: Claim[]; hasMore: boolean };

/** Home's spending ring (F5): approved, pending and rejected expenses in the period. */
export function SpendingChart({ claims, hasMore }: SpendingChartProps) {
  const titleId = useId();
  const { amounts, total } = spendingByStatus(claims);
  if (total <= 0) return null;
  const currencySymbol = claims.find((claim) => claim.currencySymbol)?.currencySymbol ?? "";
  const slices = arcs(amounts, total);
  const gap = slices.length > 1 ? GAP : 0;

  return (
    <section
      data-testid={TEST_IDS.spendingChart}
      aria-labelledby={titleId}
      className="rounded-lg border p-4"
    >
      <h2 id={titleId} className="text-base font-medium">
        {messages.chart.title}
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-6">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="size-28 shrink-0 -rotate-90">
          {slices.map(({ status, stroke, length, offset }) => (
            <circle
              key={status}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              strokeDasharray={`${Math.max(length - gap, 0)} ${CIRCUMFERENCE}`}
              strokeDashoffset={-offset}
              className={stroke}
            />
          ))}
        </svg>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{messages.chart.total}</p>
          <p className="text-xl font-semibold">
            <AmountText amount={total} currencySymbol={currencySymbol} />
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {SLICES.map(({ status, swatch }) => (
              <li key={status} className="flex items-center gap-2">
                <span aria-hidden className={`size-3 shrink-0 rounded-sm ${swatch}`} />
                <span className="flex-1">{messages.claims.filters[status]}</span>
                <AmountText amount={amounts[status]} currencySymbol={currencySymbol} />
                <span className="w-12 text-right text-muted-foreground tabular-nums">
                  {Math.round((amounts[status] / total) * PERCENT)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {hasMore ? (
        <p className="mt-3 text-sm text-muted-foreground">{messages.chart.loadedOnly}</p>
      ) : null}
    </section>
  );
}
