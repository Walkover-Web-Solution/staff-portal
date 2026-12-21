import "server-only";

import { connection } from "next/server";

import { getServerEnv } from "./env";

/** MSG91 OTP widget settings. Both go to the browser to start the widget, so they are public by design. */
export type OtpWidgetConfig = { widgetId: string; tokenAuth: string };

/**
 * Read per request (decision D11), so changing the host's env vars needs no rebuild.
 * Returns null when either value is missing, and the sign-in page says so.
 */
export async function getOtpWidgetConfig(): Promise<OtpWidgetConfig | null> {
  await connection();
  const { MSG91_OTP_WIDGET_ID: widgetId, MSG91_OTP_TOKEN_AUTH: tokenAuth } = getServerEnv();
  return widgetId && tokenAuth ? { widgetId, tokenAuth } : null;
}
