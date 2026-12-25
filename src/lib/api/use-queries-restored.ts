"use client";

import { useSyncExternalStore } from "react";

import { queriesRestored } from "./persist-queries";

/** False until the data saved on the device has been read. */
export function useQueriesRestored(): boolean {
  return useSyncExternalStore(queriesRestored.subscribe, queriesRestored.get, () => false);
}
