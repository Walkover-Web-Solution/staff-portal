"use client";

import { useMemo } from "react";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { DEFAULT_REGION } from "@/constants/regions";
import { useGiddhClient } from "@/lib/api";
import { appError } from "@/lib/api/errors";
import type { GiddhClient } from "@/lib/api/giddh-client";
import {
  giddhLoginBodySchema,
  type OtpLoginResult,
  parseLoginBody,
  sessionFromLogin,
} from "@/lib/auth/login-response";
import {
  clearPendingTwoFactor,
  readPendingTwoFactor,
  writePendingTwoFactor,
} from "@/lib/auth/pending-two-factor";
import { clearSession, readSession, writeSession } from "@/lib/auth/session-store";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

function requirePending() {
  const pending = readPendingTwoFactor();
  if (!pending) {
    throw appError(
      APP_ERROR_CODE.validation,
      messages.auth.verifyExpired,
      HTTP_STATUS.unauthorized,
    );
  }
  return pending;
}

/** Sign-in calls, made from the browser straight to Giddh (decision D12). */
export function createAuthApi(giddh: GiddhClient) {
  return {
    /** POST /v2/auth-login with the MSG91 widget token (D2). The token works once. */
    async otpLogin(accessToken: string): Promise<OtpLoginResult> {
      // Q4 (region before login) is open, so sign-in uses the default region.
      const region = DEFAULT_REGION;
      const body = await giddh.request<unknown>({
        path: GIDDH_API.otpLogin(),
        method: "POST",
        body: { accessToken },
        region,
      });
      const login = parseLoginBody(body);
      if (login.kind === "twoFactor") {
        writePendingTwoFactor({
          mobileNumber: login.body.contactNumber,
          countryCode: login.body.countryCode,
          region,
        });
        return { next: "verify" };
      }
      clearPendingTwoFactor();
      writeSession(sessionFromLogin(login.body));
      return { next: "home" };
    },

    /** POST /v2/verify-number finishes two-factor sign-in (A4). */
    async verifyOtp(oneTimePassword: string): Promise<void> {
      const pending = requirePending();
      const body = await giddh.request<unknown>({
        path: GIDDH_API.verifyOtp(),
        method: "POST",
        // countryCode as a string, as in the test docs (discovery D-2).
        body: {
          countryCode: pending.countryCode,
          mobileNumber: pending.mobileNumber,
          oneTimePassword,
        },
        region: pending.region,
      });
      writeSession({
        ...sessionFromLogin(giddhLoginBodySchema.parse(body)),
        region: pending.region,
      });
      clearPendingTwoFactor();
    },

    /** POST /generate-otp sends a new two-factor code (A5). */
    async resendOtp(): Promise<void> {
      const pending = requirePending();
      await giddh.request<unknown>({
        path: GIDDH_API.resendOtp(),
        method: "POST",
        body: { countryCode: pending.countryCode, mobileNumber: pending.mobileNumber },
        region: pending.region,
      });
    },

    /** Ends the Giddh session, and always signs out here even if Giddh fails (mobile parity). */
    async logout(): Promise<void> {
      const session = readSession();
      if (session) {
        await giddh
          .request<unknown>({
            path: GIDDH_API.logout(session.user.uniqueName),
            method: "DELETE",
            session,
            quiet: true,
          })
          .catch(() => undefined);
      }
      clearSession();
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;

/** Components use this, never fetch. */
export function useAuthApi(): AuthApi {
  const giddh = useGiddhClient();
  return useMemo(() => createAuthApi(giddh), [giddh]);
}
