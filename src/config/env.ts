import "server-only";

import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .pipe(z.url().optional());

const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .optional();

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  GIDDH_API_URL: z.url().default("https://apitest.giddh.com"),
  GIDDH_API_URL_UK: optionalUrl.default(""),
  SESSION_PASSWORD: z.string().min(32, "SESSION_PASSWORD must be at least 32 characters"),
  GOOGLE_CLIENT_ID: optionalText,
  MSG91_OTP_WIDGET_ID: optionalText,
  MSG91_OTP_TOKEN_AUTH: optionalText,
  MSG91_CHAT_WIDGET_ID: optionalText,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/** Safe to read at build time: needs no secrets. */
export const IS_PRODUCTION = process.env.NODE_ENV === "production";

/**
 * The only place that reads process.env. Validated on first use so a missing
 * secret fails loudly at request time instead of silently misbehaving.
 */
export function getServerEnv(): ServerEnv {
  cached ??= serverEnvSchema.parse(process.env);
  return cached;
}
