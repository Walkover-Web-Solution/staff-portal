/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import { NetworkOnly, type PrecacheEntry, Serwist, type SerwistGlobalConfig } from "serwist";

import { ROUTES } from "@/constants/routes";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // Wait for the user to accept the update prompt (SKIP_WAITING message).
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Decisions D7 and D12: never cache Giddh API calls. The browser calls Giddh
    // directly, so every cross-origin fetch goes to the network only. Claims and
    // receipts are private and the device may be shared; offline shows the
    // fallback page instead of stale data.
    {
      matcher: ({ request, sameOrigin }) => !sameOrigin && request.destination === "",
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
