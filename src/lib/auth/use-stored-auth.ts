"use client";

import { useMemo, useSyncExternalStore } from "react";

import { STORAGE_KEY } from "@/constants/storage";

import { type PendingTwoFactor, parsePendingTwoFactor } from "./pending-two-factor";
import type { Session } from "./session-schema";
import { parseSession, readRawSession, subscribeSession } from "./session-store";

/** Before hydration the server can't see browser storage, so callers show a loading state. */
type Stored<T> = { ready: false; value: null } | { ready: true; value: T | null };

const NOT_READY = { ready: false, value: null } as const;
const noSubscription = () => () => {};

/** The stored session, kept current across this tab and others. */
export function useStoredSession(): Stored<Session> {
  const raw = useSyncExternalStore(subscribeSession, readRawSession, () => undefined);
  return useMemo(
    () => (raw === undefined ? NOT_READY : { ready: true, value: parseSession(raw) }),
    [raw],
  );
}

/** The pending two-factor step, if one was started in this tab in the last 10 minutes. */
export function usePendingTwoFactor(): Stored<PendingTwoFactor> {
  const raw = useSyncExternalStore(
    noSubscription,
    () => window.sessionStorage.getItem(STORAGE_KEY.pendingTwoFactor),
    () => undefined,
  );
  return useMemo(
    () => (raw === undefined ? NOT_READY : { ready: true, value: parsePendingTwoFactor(raw) }),
    [raw],
  );
}
