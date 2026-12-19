/** App-wide numbers and formats. Change them here, never inline. */
export const APP_CONFIG = {
  /** Claims per page, same as the mobile app. */
  claimsPageSize: 50,
  receipts: {
    maxFiles: 5,
    maxBytes: 2 * 1024 * 1024,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  session: {
    /** Renew the Giddh session when less than this is left (decision D3). */
    renewWithinHours: 24,
  },
  /** Date format the Giddh API uses in bodies and responses. */
  apiDateFormat: "DD-MM-YYYY",
  apiLanguage: "en",
  otp: { minLength: 4, maxLength: 6 },
} as const;
