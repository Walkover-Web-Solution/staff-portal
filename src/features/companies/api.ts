import { API_ROUTES } from "@/constants/routes";
import { apiClient } from "@/lib/api";
import type { PublicSession } from "@/lib/auth/session-schema";

import type { Branch, Company } from "./schema";

/** Browser-side company and branch calls. */
export const companiesApi = {
  session: (signal?: AbortSignal) => apiClient.get<PublicSession>(API_ROUTES.session, signal),
  companies: (signal?: AbortSignal) => apiClient.get<Company[]>(API_ROUTES.companies, signal),
  selectCompany: (uniqueName: string) =>
    apiClient.put<PublicSession>(API_ROUTES.selectedCompany, { uniqueName }),
  branches: (signal?: AbortSignal) => apiClient.get<Branch[]>(API_ROUTES.branches, signal),
  selectBranch: (uniqueName: string) =>
    apiClient.put<PublicSession>(API_ROUTES.selectedBranch, { uniqueName }),
};
