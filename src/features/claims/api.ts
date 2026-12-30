import { RECEIPT_UPLOAD_FIELD, type ClaimType } from "@/constants/claims";
import { API_ROUTES } from "@/constants/routes";
import { apiClient } from "@/lib/api";
import type { FinancialYear } from "@/lib/formatters/date-range";

import type { Account, CreateClaimInput } from "./create-schema";
import type { ClaimRecord } from "./record";
import type { ClaimsPage, ClaimsQuery, Workspace } from "./schema";

const withQuery = (url: string, query: Record<string, string>) =>
  `${url}?${new URLSearchParams(query)}`;

/** Browser-side claim calls. */
export const claimsApi = {
  list: ({ page, ...scope }: ClaimsQuery, signal?: AbortSignal) =>
    apiClient.get<ClaimsPage>(
      withQuery(API_ROUTES.claims, { ...scope, page: String(page) }),
      signal,
    ),
  record: (scope: Workspace, claimId: string, signal?: AbortSignal) =>
    apiClient.get<ClaimRecord | null>(withQuery(API_ROUTES.claim(claimId), scope), signal),
  financialYears: (signal?: AbortSignal) =>
    apiClient.get<FinancialYear[]>(API_ROUTES.financialYears, signal),
  paymentModes: (scope: Workspace, signal?: AbortSignal) =>
    apiClient.get<Account[]>(withQuery(API_ROUTES.paymentModes, scope), signal),
  accounts: (scope: Workspace, type: ClaimType, signal?: AbortSignal) =>
    apiClient.get<Account[]>(withQuery(API_ROUTES.accounts, { ...scope, type }), signal),
  uploadReceipt: (scope: Workspace, file: File) => {
    const form = new FormData();
    form.append(RECEIPT_UPLOAD_FIELD, file, file.name);
    return apiClient.post<{ uniqueName: string }>(withQuery(API_ROUTES.receipts, scope), form);
  },
  create: (input: CreateClaimInput) => apiClient.post<void>(API_ROUTES.claims, input),
};
