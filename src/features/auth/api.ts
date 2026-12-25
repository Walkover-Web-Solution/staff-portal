import { API_ROUTES } from "@/constants/routes";
import { apiClient } from "@/lib/api";
import type { OtpLoginResult } from "@/lib/auth/login-response";

/** Browser-side auth calls. Components use these, never fetch. */
export const authApi = {
  otpLogin: (accessToken: string) =>
    apiClient.post<OtpLoginResult>(API_ROUTES.otpLogin, { accessToken }),
  verifyOtp: (oneTimePassword: string) =>
    apiClient.post<void>(API_ROUTES.verifyOtp, { oneTimePassword }),
  resendOtp: () => apiClient.post<void>(API_ROUTES.resendOtp),
  logout: () => apiClient.post<void>(API_ROUTES.logout),
};
