"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { APP_CONFIG } from "@/config/app";
import { DATE_PRESET, type DatePreset } from "@/constants/date-presets";
import { QUERY_KEYS } from "@/constants/query-keys";
import {
  type DateRange,
  financialYearRange,
  isValidRange,
  presetRange,
} from "@/lib/formatters/date-range";
import { messages } from "@/messages";

import { claimsApi } from "./api";
import type { Claim, ClaimsQuery } from "./schema";

const FIRST_PAGE = 1;

/** The chosen period as API dates. `range` is null while it can't be used; `problem` says why. */
export function usePeriod(company: string, preset: DatePreset, custom: DateRange) {
  const [today, setToday] = useState(() => new Date());
  const isFinancialYear = preset === DATE_PRESET.financialYear;

  const years = useQuery({
    queryKey: QUERY_KEYS.financialYears(company),
    queryFn: ({ signal }) => claimsApi.financialYears(signal),
    enabled: isFinancialYear,
  });

  let range: DateRange | null = null;
  let problem: string | null = null;
  if (preset === DATE_PRESET.custom) {
    if (isValidRange(custom)) range = custom;
    else if (custom.from && custom.to) problem = messages.claims.rangeInvalid;
  } else if (preset === DATE_PRESET.financialYear) {
    if (years.data) {
      range = financialYearRange(years.data, today);
      if (!range) problem = messages.claims.noFinancialYear;
    }
  } else {
    range = presetRange(preset, today);
  }

  return {
    preset,
    range,
    problem,
    loadError: isFinancialYear ? years.error : null,
    retry: () => void years.refetch(),
    /** The app may stay open past midnight, so refresh also moves "today". */
    refreshToday: () => setToday(new Date()),
  };
}

export type ClaimsScope = Pick<ClaimsQuery, "company" | "branch">;

/** Claims for a period, 50 at a time. Pages can overlap when a claim is added, so rows are unique. */
export function useClaims(scope: ClaimsScope, range: DateRange | null) {
  const query = { ...scope, from: range?.from ?? "", to: range?.to ?? "" };
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.claims(query),
    queryFn: ({ pageParam, signal }) => claimsApi.list({ ...query, page: pageParam }, signal),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: ({ page, totalPages }) => (page < totalPages ? page + 1 : undefined),
    enabled: range !== null,
    // An approver can change a claim at any moment, so coming back to the list
    // or to the browser tab always asks Giddh again.
    staleTime: APP_CONFIG.claimsStaleMs,
    refetchOnWindowFocus: true,
    select: ({ pages }): Claim[] => [
      ...new Map(
        pages.flatMap((page) => page.claims).map((claim) => [claim.uniqueName, claim]),
      ).values(),
    ],
  });
}
