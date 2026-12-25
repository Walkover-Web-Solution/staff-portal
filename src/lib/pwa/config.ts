/** Built into public/ by scripts/build-sw.mjs after `next build` (D10). */
export const SERVICE_WORKER_URL = "/sw.js";
export const SERVICE_WORKER_SCOPE = "/";

/** Caches the service worker fills at run time. */
export const SW_CACHE = {
  /** Page shells: the same for everyone, no private data in them. */
  pages: "app-pages",
  /** Receipt photos already looked at. Private, so removed at log-out. */
  receipts: "receipt-images",
} as const;

/** Header Next sends when it asks for a page's data instead of the page itself. */
export const RSC_HEADER = "RSC";
