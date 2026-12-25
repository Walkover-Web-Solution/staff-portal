import { dehydrate, type DehydratedState, hydrate, type QueryClient } from "@tanstack/react-query";

import { APP_CONFIG } from "@/config/app";
import { OFFLINE_DB } from "@/constants/storage-keys";
import { idb } from "@/lib/storage/idb";

/**
 * Keeps the lists the app has loaded on the device, so they can be shown
 * without a connection (D15). It holds what the person could already see on
 * screen and nothing else: no tokens. Log-out removes it.
 */
type SavedQueries = { id: string; savedAt: number; state: DehydratedState };

let restored = false;
const listeners = new Set<() => void>();

/** True once saved data has been read (or found missing). Screens wait for it before saying "nothing saved". */
export const queriesRestored = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => restored,
};

async function restore(client: QueryClient) {
  try {
    const saved = await idb.get<SavedQueries>(OFFLINE_DB.cache, OFFLINE_DB.savedQueries);
    const fresh = saved && Date.now() - saved.savedAt < APP_CONFIG.offline.cacheMaxAgeMs;
    // Anything already loaded from the server is newer and is kept.
    if (fresh) hydrate(client, saved.state);
  } catch {
    // No saved data: the app works as before, online only.
  }
  restored = true;
  listeners.forEach((listener) => listener());
}

/** Reads saved data once, then saves again after every change. Returns how to stop. */
export function persistQueries(client: QueryClient): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let lastSave = 0;
  let unsubscribe = () => {};
  const save = () => {
    clearTimeout(timer);
    timer = undefined;
    lastSave = Date.now();
    const state = dehydrate(client);
    // Nothing in memory (after log-out, say) means nothing is kept on the device either.
    if (state.queries.length === 0) {
      void clearSavedQueries();
      return;
    }
    const record: SavedQueries = { id: OFFLINE_DB.savedQueries, savedAt: lastSave, state };
    void idb.put(OFFLINE_DB.cache, record).catch(() => undefined);
  };
  void restore(client).then(() => {
    if (stopped) return;
    unsubscribe = client.getQueryCache().subscribe((event) => {
      // Only results matter, not who is watching them.
      if (event.type !== "updated" && event.type !== "removed") return;
      // At once after a quiet spell, then at most once per delay while results keep coming.
      if (timer !== undefined) return;
      const wait = Math.max(0, lastSave + APP_CONFIG.offline.saveDelayMs - Date.now());
      timer = setTimeout(save, wait);
    });
  });
  // Leaving the page or the app must not lose what was just loaded.
  const saveNow = () => {
    if (timer !== undefined) save();
  };
  const onHidden = () => {
    if (document.visibilityState === "hidden") saveNow();
  };
  window.addEventListener("pagehide", saveNow);
  document.addEventListener("visibilitychange", onHidden);
  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
    window.removeEventListener("pagehide", saveNow);
    document.removeEventListener("visibilitychange", onHidden);
  };
}

export const clearSavedQueries = () => idb.clear(OFFLINE_DB.cache).catch(() => undefined);
