import { DATE_PRESET, type DatePreset } from "@/constants/date-presets";

import { fromApiDate, toApiDate } from "./date";

/** Both ends are included, as DD-MM-YYYY. */
export type DateRange = { from: string; to: string };
export type FinancialYear = { starts: string; ends: string };

const MONTHS_PER_QUARTER = 3;

const range = (from: Date, to: Date): DateRange => ({ from: toApiDate(from), to: toApiDate(to) });

/** Dates for a shortcut. Financial year and custom need more input, so they are handled apart. */
export function presetRange(
  preset: Exclude<DatePreset, "financialYear" | "custom">,
  today: Date,
): DateRange {
  const year = today.getFullYear();
  const month = today.getMonth();
  const quarterStart = month - (month % MONTHS_PER_QUARTER);
  switch (preset) {
    case DATE_PRESET.thisMonth:
      return range(new Date(year, month, 1), today);
    case DATE_PRESET.lastMonth:
      return range(new Date(year, month - 1, 1), new Date(year, month, 0));
    case DATE_PRESET.thisQuarter:
      return range(new Date(year, quarterStart, 1), today);
    case DATE_PRESET.lastQuarter:
      return range(
        new Date(year, quarterStart - MONTHS_PER_QUARTER, 1),
        new Date(year, quarterStart, 0),
      );
  }
}

/** Start of the company's financial year that contains today, up to today. Null when none does. */
export function financialYearRange(years: FinancialYear[], today: Date): DateRange | null {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const current = years.find(({ starts, ends }) => {
    const start = fromApiDate(starts)?.getTime();
    const end = fromApiDate(ends)?.getTime();
    return start !== undefined && end !== undefined && start <= day && day <= end;
  });
  return current ? { from: current.starts, to: toApiDate(today) } : null;
}

/** True when both dates are real and in order. */
export function isValidRange({ from, to }: DateRange): boolean {
  const start = fromApiDate(from);
  const end = fromApiDate(to);
  return start !== null && end !== null && start.getTime() <= end.getTime();
}
