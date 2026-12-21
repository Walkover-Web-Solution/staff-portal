"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { LOGIN_REASON, ROUTES } from "@/constants/routes";
import { useGiddhClient } from "@/lib/api";
import { renewIfNeeded } from "@/lib/auth/renew-session";
import { clearSession, isExpired, takeEndReason } from "@/lib/auth/session-store";
import { useStoredSession } from "@/lib/auth/use-stored-auth";

/**
 * Signed-in pages render only with a live session (decision D12: the server
 * can't see browser storage, so this check runs in the browser).
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const giddh = useGiddhClient();
  const { ready, value: session } = useStoredSession();
  const expired = session ? isExpired(session) : false;

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      const reason = takeEndReason();
      router.replace(reason ? `${ROUTES.login}?reason=${reason}` : ROUTES.login);
    } else if (expired) {
      clearSession(LOGIN_REASON.expired);
    } else {
      void renewIfNeeded(giddh);
    }
  }, [ready, session, expired, router, giddh]);

  if (!session || expired) return <LoadingState />;
  return <>{children}</>;
}
