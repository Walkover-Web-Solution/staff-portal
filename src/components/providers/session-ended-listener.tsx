"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LOGIN_REASON, ROUTES } from "@/constants/routes";
import { SESSION_ENDED_EVENT } from "@/lib/api";

/**
 * When any API call says the session ended, go to sign-in. The lists go, from
 * memory and from the device. A half-written claim and claims waiting to upload
 * stay for the same person signing in again; someone else signing in removes
 * them (see OfflineProvider).
 */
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
