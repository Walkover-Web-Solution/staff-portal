import { HTTP_HEADER, HTTP_STATUS } from "@/constants/http";
import { APP_ERROR_CODE } from "@/types/api";

import { AppError, appError, isAppErrorBody } from "./errors";

/** Fired when the BFF says the session ended; the app shell redirects to sign-in. */
export const SESSION_ENDED_EVENT = "pc:session-ended";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    [HTTP_HEADER.timezoneOffset]: String(new Date().getTimezoneOffset()),
  };
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body,
      signal: options.signal,
      credentials: "same-origin",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw appError(APP_ERROR_CODE.network, undefined, 0);
  }

  if (response.status === HTTP_STATUS.noContent) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (response.ok) return data as T;

  const error = isAppErrorBody(data)
    ? new AppError(data.error.code, data.error.message, response.status)
    : appError(APP_ERROR_CODE.unknown, undefined, response.status);
  if (error.code === APP_ERROR_CODE.unauthorized && typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
  }
  throw error;
}

/**
 * The browser's only API client. It talks to our BFF (/api/*), never to Giddh.
 * Feature services call it; pages and components never call fetch.
 */
export const apiClient = {
  get: <T>(url: string, signal?: AbortSignal) => request<T>(url, { signal }),
  post: <T>(url: string, body?: unknown) => request<T>(url, { method: "POST", body }),
  put: <T>(url: string, body?: unknown) => request<T>(url, { method: "PUT", body }),
  delete: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};
