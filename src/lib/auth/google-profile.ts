import "server-only";

import { z } from "zod";

import { APP_CONFIG } from "@/config/app";
import { GOOGLE_SIGN_IN } from "@/constants/google";
import { HTTP_HEADER } from "@/constants/http";

import { googleAccountSchema, type GoogleAccount } from "./google-account-schema";

/** The fields of Google's userinfo answer that we use. */
const userInfoSchema = z.object({
  email: z.string(),
  name: z.string().optional(),
  picture: z.string().optional(),
});

/**
 * Name, email and photo of the Google account behind a token, for the "last
 * account" button. Null when Google does not answer in time or answers with
 * something else: signing in never depends on it.
 */
export async function fetchGoogleAccount(accessToken: string): Promise<GoogleAccount | null> {
  try {
    const response = await fetch(GOOGLE_SIGN_IN.userInfoUrl, {
      headers: { [HTTP_HEADER.authorization]: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(APP_CONFIG.googleProfileTimeoutMs),
    });
    if (!response.ok) return null;
    const info = userInfoSchema.safeParse(await response.json());
    if (!info.success) return null;
    return toGoogleAccount({
      name: info.data.name,
      email: info.data.email,
      photoUrl: info.data.picture,
    });
  } catch {
    return null;
  }
}

/** Null unless the values make a usable account. A photo that is not https is dropped. */
export function toGoogleAccount(value: {
  name?: string;
  email?: string;
  photoUrl?: string;
}): GoogleAccount | null {
  const account = googleAccountSchema.safeParse(value);
  if (account.success) return account.data;
  const withoutPhoto = googleAccountSchema.safeParse({ name: value.name, email: value.email });
  return withoutPhoto.success ? withoutPhoto.data : null;
}
