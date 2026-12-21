"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { LOGIN_REASON } from "@/constants/routes";
import { SESSION_ENDED_EVENT } from "@/lib/api";
import { clearSession } from "@/lib/auth/session-store";

/** When Giddh says the session ended, clear cached data and sign out; SessionGate goes to sign-in. */
export function SessionEndedListener() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const onEnded = () => {
      queryClient.clear();
      clearSession(LOGIN_REASON.expired);
    };
    window.addEventListener(SESSION_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, onEnded);
  }, [queryClient]);

  return null;
}
