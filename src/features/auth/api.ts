import { API_ROUTES } from "@/constants/routes";
import { apiClient } from "@/lib/api";

/** Browser-side auth calls. Components use these, never fetch. */
export const authApi = {
  logout: () => apiClient.post<void>(API_ROUTES.logout),
};
