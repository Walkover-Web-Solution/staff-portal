"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

/**
 * False on the server and during the first browser render, true afterwards.
 * Screens that show remembered or cached data wait for it, so the first render
 * always matches the HTML the server sent.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
