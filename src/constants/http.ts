/** Headers the Giddh client sends. */
export const HTTP_HEADER = {
  giddhSession: "Session-Id",
  giddhAccessToken: "Access-Token",
} as const;

export const HTTP_STATUS = {
  ok: 200,
  created: 201,
  noContent: 204,
  badRequest: 400,
  unauthorized: 401,
  notFound: 404,
  tooManyRequests: 429,
  serverError: 500,
  serviceUnavailable: 503,
} as const;
