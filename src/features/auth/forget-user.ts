import type { QueryClient } from "@tanstack/react-query";

import { outbox } from "@/features/claims/outbox";
import { clearSavedQueries } from "@/lib/api/persist-queries";
import { SW_CACHE } from "@/lib/pwa/config";
import { clearUserStorage } from "@/lib/storage/local-store";

/**
 * Removes everything one person left on this device: saved lists, claims
 * waiting to upload, drafts, filters and receipt photos. Device settings such
 * as the theme stay. Used at log-out and when someone else signs in.
 */
export async function forgetUser(
  queryClient: QueryClient,
  keep?: (key: readonly unknown[]) => boolean,
) {
  if (keep) queryClient.removeQueries({ predicate: (query) => !keep(query.queryKey) });
  else queryClient.clear();
  clearUserStorage();
  await Promise.all([
    outbox.clear(),
    clearSavedQueries(),
    typeof caches === "undefined" ? null : caches.delete(SW_CACHE.receipts).catch(() => false),
  ]);
}
