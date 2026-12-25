/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  type PrecacheEntry,
  Serwist,
  type SerwistGlobalConfig,
  type SerwistPlugin,
} from "serwist";

import { APP_CONFIG } from "@/config/app";
import { OFFLINE_PAGES, RECEIPT_IMAGE_PATH, ROUTES } from "@/constants/routes";
import { RSC_HEADER, SW_CACHE } from "@/lib/pwa/config";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const SECONDS_PER_DAY = 24 * 60 * 60;
const { offline, receipts } = APP_CONFIG;

/** Only a real, final answer is kept: never an error or a redirect to sign-in. */
const onlyGoodAnswers: SerwistPlugin = {
  cacheWillUpdate: async ({ response }) => (response.ok && !response.redirected ? response : null),
};

/** A page shell is the same whatever its query string, so one copy serves them all. */
const withoutQuery: SerwistPlugin = {
  cacheKeyWillBeUsed: async ({ request }) => {
    const url = new URL(request.url);
    return url.origin + url.pathname;
  },
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // Wait for the user to accept the update prompt (SKIP_WAITING message).
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Page shells (D15): the newest when online, the saved copy when not.
    {
      matcher: ({ request, sameOrigin, url }) =>
        sameOrigin && !request.headers.has(RSC_HEADER) && OFFLINE_PAGES.includes(url.pathname),
      handler: new NetworkFirst({
        cacheName: SW_CACHE.pages,
        networkTimeoutSeconds: offline.pageNetworkTimeoutSeconds,
        plugins: [
          onlyGoodAnswers,
          withoutQuery,
          new ExpirationPlugin({
            maxEntries: OFFLINE_PAGES.length * 2,
            maxAgeSeconds: offline.pageCacheDays * SECONDS_PER_DAY,
          }),
        ],
      }),
    },
    // Page data for in-app navigation is never kept: offline, Next then loads
    // the whole page, which comes from the shells above. One path, easy to reason about.
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && request.headers.has(RSC_HEADER),
      handler: new NetworkOnly(),
    },
    // Receipt photos never change, so one that was opened can be shown again offline.
    {
      matcher: ({ sameOrigin, url }) => sameOrigin && RECEIPT_IMAGE_PATH.test(url.pathname),
      handler: new CacheFirst({
        cacheName: SW_CACHE.receipts,
        plugins: [
          onlyGoodAnswers,
          new ExpirationPlugin({
            maxEntries: receipts.offlineMaxImages,
            maxAgeSeconds: offline.pageCacheDays * SECONDS_PER_DAY,
          }),
        ],
      }),
    },
    // The rest of our API is never cached here. What is shown offline is saved
    // by the app itself, where log-out can remove it (D15).
    {
      matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith("/api/"),
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      { url: ROUTES.offline, matcher: ({ request }) => request.destination === "document" },
    ],
  },
});

serwist.addEventListeners();
