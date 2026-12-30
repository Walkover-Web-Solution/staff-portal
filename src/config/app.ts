/** App-wide numbers and formats. Change them here, never inline. */
export const APP_CONFIG = {
  /** Claims per page, same as the mobile app. */
  claimsPageSize: 50,
  /** Claims are never served from memory without asking Giddh: an approver may have acted. */
  claimsStaleMs: 0,
  /** `v3/account-search` answers 50 rows a page (Giddh API docs), so the server reads page after page. */
  accountsPageSize: 50,
  /** Stop reading account pages here, so a misbehaving API can't loop forever. */
  accountsMaxPages: 40,
  receipts: {
    maxFiles: 5,
    maxBytes: 2 * 1024 * 1024,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    /** A photo over the size limit is scaled down in the browser before upload (D13). */
    shrinkMaxSide: 2000,
    shrinkQuality: 0.8,
    /** A photo taken with the in-app camera: its size and JPEG quality. */
    cameraIdealWidth: 1920,
    cameraIdealHeight: 1080,
    cameraQuality: 0.9,
    /** How long the browser may keep a receipt image it has already loaded. */
    imageCacheSeconds: 3600,
    /** Receipt photos kept for offline viewing. */
    offlineMaxImages: 60,
  },
  session: {
    /** Renew the Giddh session when less than this is left (decision D3). */
    renewWithinHours: 24,
  },
  offline: {
    /** Saved data older than this is not shown offline. Also how long unused data stays in memory. */
    cacheMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
    /** While results keep arriving, they are written to the device at most this often. */
    saveDelayMs: 300,
    /** Pages kept by the service worker for offline use. */
    pageCacheDays: 30,
    /** Give the network this long before showing the saved page. */
    pageNetworkTimeoutSeconds: 4,
  },
  /** The same amount within this many days is pointed out as a possible duplicate. */
  similarClaimDays: 7,
  /** Pages of 50 read around a date when looking for a duplicate. */
  similarClaimMaxPages: 5,
  /** Changed claims named one by one; the rest are counted. */
  updatesShown: 5,
  /** Company and branch lists show a search box from this many rows. */
  searchFromItems: 6,
  /** Date format the Giddh API uses in bodies and responses. */
  apiDateFormat: "DD-MM-YYYY",
  apiLanguage: "en",
  otp: { minLength: 4, maxLength: 6 },
  /** Give Google this long to return the account's name and photo; sign-in goes on without them. */
  googleProfileTimeoutMs: 4000,
} as const;
