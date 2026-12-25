"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { CLAIM_FILTER, type ClaimFilter } from "@/constants/claims";
import { DATE_PRESET, type DatePreset, DEFAULT_DATE_PRESET } from "@/constants/date-presets";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { URL_PARAM } from "@/constants/url-params";
import type { DateRange } from "@/lib/formatters/date-range";
import { readStored, writeStored } from "@/lib/storage/local-store";
import { readUrlParam, writeUrlParams } from "@/lib/url-state";

import type { Workspace } from "./schema";

const filtersSchema = z.object({
  period: z.enum(DATE_PRESET).catch(DEFAULT_DATE_PRESET),
  /** Custom dates, DD-MM-YYYY. Empty until chosen. */
  from: z.string().catch(""),
  to: z.string().catch(""),
  status: z.enum(CLAIM_FILTER).catch(CLAIM_FILTER.all),
});
export type ClaimsFilters = z.infer<typeof filtersSchema>;

export const DEFAULT_CLAIMS_FILTERS: ClaimsFilters = {
  period: DEFAULT_DATE_PRESET,
  from: "",
  to: "",
  status: CLAIM_FILTER.all,
};

/** Filters named in the address, or null when it names none. */
export function filtersFromUrl(): ClaimsFilters | null {
  const period = readUrlParam(URL_PARAM.period);
  const status = readUrlParam(URL_PARAM.status);
  if (period === null && status === null) return null;
  return filtersSchema.parse({
    period: period ?? undefined,
    status: status ?? undefined,
    from: readUrlParam(URL_PARAM.from) ?? "",
    to: readUrlParam(URL_PARAM.to) ?? "",
  });
}

/** The address shows only what differs from the default view, so it stays short. */
export function filtersToUrl(filters: ClaimsFilters): Record<string, string | null> {
  const custom = filters.period === DATE_PRESET.custom;
  return {
    [URL_PARAM.period]: filters.period === DEFAULT_DATE_PRESET ? null : filters.period,
    [URL_PARAM.status]: filters.status === CLAIM_FILTER.all ? null : filters.status,
    [URL_PARAM.from]: custom ? filters.from : null,
    [URL_PARAM.to]: custom ? filters.to : null,
  };
}

/**
 * Period and status of the claims list. The address wins when it names
 * filters (a reload or a shared link); otherwise the list opens the way this
 * person left it for this company and branch.
 * Rendered only in the browser, after the first render (WorkspaceGate).
 */
export function useClaimsFilters(scope: Workspace) {
  const key = STORAGE_KEYS.claimsFilters(scope);
  const [filters, setFilters] = useState<ClaimsFilters>(
    () => filtersFromUrl() ?? readStored(key, filtersSchema) ?? DEFAULT_CLAIMS_FILTERS,
  );
  // Also runs when Next shows this page again after another one, whose address had no filters.
  useEffect(() => writeUrlParams(filtersToUrl(filters)), [filters]);

  const update = (changes: Partial<ClaimsFilters>) => {
    const next = { ...filters, ...changes };
    setFilters(next);
    writeStored(key, next);
  };
  return {
    filters,
    setPeriod: (period: DatePreset) => update({ period }),
    setCustom: (range: Partial<DateRange>) => update(range),
    setStatus: (status: ClaimFilter) => update({ status }),
  };
}
