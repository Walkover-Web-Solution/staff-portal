import { API_ROUTES } from "@/constants/routes";
import { apiClient } from "@/lib/api";
import type { FinancialYear } from "@/lib/formatters/date-range";

import type { ClaimsPage, ClaimsQuery } from "./schema";

/** Browser-side claim calls. */
export const claimsApi = {
  list: ({ page, ...scope }: ClaimsQuery, signal?: AbortSignal) => {
    const params = new URLSearchParams({ ...scope, page: String(page) });
    return apiClient.get<ClaimsPage>(`${API_ROUTES.claims}?${params}`, signal);
  },
  financialYears: (signal?: AbortSignal) =>
    apiClient.get<FinancialYear[]>(API_ROUTES.financialYears, signal),
};
