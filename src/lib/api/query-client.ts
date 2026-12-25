import { onlineManager, QueryClient } from "@tanstack/react-query";

import { APP_CONFIG } from "@/config/app";

import { APP_ERROR_CODE } from "@/types/api";

import { AppError } from "./errors";

const STALE_TIME_MS = 30_000;
const MAX_RETRIES = 2;
/** Errors that a retry can't fix. */
const NO_RETRY = new Set<string>([
  APP_ERROR_CODE.unauthorized,
  APP_ERROR_CODE.validation,
  APP_ERROR_CODE.notFound,
]);

export function createQueryClient(): QueryClient {
  // TanStack assumes a connection until told otherwise; an app opened offline must not.
  if (typeof navigator !== "undefined") onlineManager.setOnline(navigator.onLine);
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        // Lists stay in memory (and so on the device) long enough to be useful offline.
        gcTime: APP_CONFIG.offline.cacheMaxAgeMs,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          !(error instanceof AppError && NO_RETRY.has(error.code)) && failureCount < MAX_RETRIES,
      },
      mutations: { retry: false },
    },
  });
}
