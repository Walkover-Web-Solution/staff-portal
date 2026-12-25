import { z } from "zod";

import type { OtpLoginResult } from "./login-response";

/**
 * The Google account last used to sign in on this device: enough to greet the
 * person and to tell Google which account to offer. Never a token.
 */
export const googleAccountSchema = z.object({
  name: z.string().trim().max(200).default(""),
  email: z.email().max(320),
  /** Only https, so a stored value can never point the page at anything else. */
  photoUrl: z.string().startsWith("https://").max(2000).optional(),
});

export type GoogleAccount = z.infer<typeof googleAccountSchema>;

/** What the Google sign-in route tells the browser: where to go, and whom to remember. */
export type GoogleLoginResult = OtpLoginResult & { account: GoogleAccount | null };
