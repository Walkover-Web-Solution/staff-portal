import { QueryClient } from "@tanstack/react-query";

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
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          !(error instanceof AppError && NO_RETRY.has(error.code)) && failureCount < MAX_RETRIES,
      },
      mutations: { retry: false },
    },
  });
}
