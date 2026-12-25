/** Headers shared by our browser client and BFF. */
export const HTTP_HEADER = {
  /** Browser timezone offset in minutes (Date#getTimezoneOffset), forwarded to Giddh as `z`. */
  timezoneOffset: "x-timezone-offset",
  giddhSession: "Session-Id",
  giddhAccessToken: "Access-Token",
  authorization: "Authorization",
  retryAfter: "retry-after",
} as const;

export const HTTP_STATUS = {
  ok: 200,
  created: 201,
  noContent: 204,
  badRequest: 400,
  unauthorized: 401,
  notFound: 404,
  conflict: 409,
  payloadTooLarge: 413,
  unsupportedMediaType: 415,
  tooManyRequests: 429,
  serverError: 500,
  serviceUnavailable: 503,
} as const;
