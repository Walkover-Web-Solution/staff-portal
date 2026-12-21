/** Envelope every Giddh JSON response uses (discovery §2). */
export type GiddhEnvelope<T> = {
  status: "success" | "error";
  body?: T;
  code?: string;
  message?: string;
};

/** Error codes the app uses for every failure it shows. */
export const APP_ERROR_CODE = {
  unauthorized: "unauthorized",
  network: "network",
  server: "server",
  notFound: "not_found",
  validation: "validation",
  unknown: "unknown",
} as const;
export type AppErrorCode = (typeof APP_ERROR_CODE)[keyof typeof APP_ERROR_CODE];
