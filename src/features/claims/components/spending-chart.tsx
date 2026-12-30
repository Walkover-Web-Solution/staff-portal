import { type ReactNode, useId } from "react";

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

type SpendingChartProps = {
  /** Undefined until they are loaded. */
  claims?: Claim[];
  hasMore: boolean;
  /** Chooses the period, for this card and the list under it. */
  period: ReactNode;
};

/** Home's spending ring (F5): approved, pending and rejected expenses in the period. */
export function SpendingChart({ claims, hasMore, period }: SpendingChartProps) {
  const titleId = useId();
  return (
    <section
      data-testid={TEST_IDS.spendingChart}
      aria-labelledby={titleId}
      className="rounded-lg border bg-card px-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold">
          {messages.chart.title}
        </h2>
        {period}
      </div>
      {claims ? <Figures claims={claims} /> : null}
      {claims && hasMore ? (
        <p className="mt-3 text-sm text-muted-foreground">{messages.chart.loadedOnly}</p>
      ) : null}
    </section>
  );
}

function Figures({ claims }: { claims: Claim[] }) {
  const { amounts, total } = spendingByStatus(claims);
  if (total <= 0) {
    return <p className="mt-2 text-sm text-muted-foreground">{messages.chart.none}</p>;
  }
  const currencySymbol = claims.find((claim) => claim.currencySymbol)?.currencySymbol ?? "";
  const slices = arcs(amounts, total);
  const gap = slices.length > 1 ? GAP : 0;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
      <div className="flex items-center gap-4">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="size-20 shrink-0 -rotate-90">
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
        <div>
          <p className="text-sm text-muted-foreground">{messages.chart.total}</p>
          <p className="text-2xl font-semibold">
            <AmountText amount={total} currencySymbol={currencySymbol} />
          </p>
        </div>
      </div>
      <ul className="grid flex-1 gap-x-8 gap-y-3 sm:grid-cols-3">
        {SLICES.map(({ status, swatch }) => (
          <li key={status} className="min-w-0">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <span aria-hidden className={`size-3 shrink-0 rounded-sm ${swatch}`} />
              {messages.claims.filters[status]}
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <AmountText
                amount={amounts[status]}
                currencySymbol={currencySymbol}
                className="font-medium"
              />
              <span className="text-sm text-muted-foreground tabular-nums">
                {Math.round((amounts[status] / total) * PERCENT)}%
              </span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
