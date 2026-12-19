import "server-only";

import { redirect } from "next/navigation";

import { LOGIN_REASON, ROUTES } from "@/constants/routes";

import { isExpired, readSession } from "./session";
import type { Session } from "./session-schema";

/**
 * Server Components call this inside <Suspense> (Cache Components rule).
 * proxy.ts only checks that a cookie exists; this checks that it is valid.
 */
export async function requireSession(): Promise<Session> {
  const session = await readSession();
  if (!session) redirect(ROUTES.login);
  if (isExpired(session)) redirect(`${ROUTES.login}?reason=${LOGIN_REASON.expired}`);
  return session;
}
