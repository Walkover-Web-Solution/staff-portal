import "server-only";

import { connection } from "next/server";

import { getServerEnv } from "./env";

/**
 * The Google client id, which goes to the browser to open Google's pop-up, so it
 * is public by design. Read per request (decision D11). Null when it is not set,
 * and the sign-in page then shows no Google button.
 */
export async function getGoogleClientId(): Promise<string | null> {
  await connection();
  return getServerEnv().GOOGLE_CLIENT_ID ?? null;
}
