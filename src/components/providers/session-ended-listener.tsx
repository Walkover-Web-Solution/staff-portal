"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LOGIN_REASON, ROUTES } from "@/constants/routes";
import { SESSION_ENDED_EVENT } from "@/lib/api";

/** When any API call says the session ended, clear cached data and go to sign-in. */
export function SessionEndedListener() {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    const onEnded = () => {
      queryClient.clear();
      router.replace(`${ROUTES.login}?reason=${LOGIN_REASON.expired}`);
    };
    window.addEventListener(SESSION_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, onEnded);
  }, [queryClient, router]);

  return null;
}
