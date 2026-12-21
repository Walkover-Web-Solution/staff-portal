import "server-only";

import { connection } from "next/server";

import type { GiddhHosts } from "@/lib/api/giddh-client";

import { getServerEnv } from "./env";

/** MSG91 OTP widget settings. Both go to the browser to start the widget, so they are public by design. */
export type OtpWidgetConfig = { widgetId: string; tokenAuth: string };

/** Everything the browser needs from env, passed down as props (only env.ts reads process.env). */
export type ClientConfig = { giddh: GiddhHosts; otpWidget: OtpWidgetConfig | null };

/**
 * Read per request (decisions D11, D12), so changing the host's env vars needs no rebuild.
 * Call it inside <Suspense> (Cache Components rule).
 */
export async function getClientConfig(): Promise<ClientConfig> {
  await connection();
  const env = getServerEnv();
  const widgetId = env.MSG91_OTP_WIDGET_ID;
  const tokenAuth = env.MSG91_OTP_TOKEN_AUTH;
  return {
    giddh: { apiUrl: env.GIDDH_API_URL, apiUrlUk: env.GIDDH_API_URL_UK },
    otpWidget: widgetId && tokenAuth ? { widgetId, tokenAuth } : null,
  };
}
