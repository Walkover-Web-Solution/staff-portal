import "server-only";

import { APP_CONFIG } from "@/config/app";
import { getServerEnv } from "@/config/env";
import { HTTP_HEADER, HTTP_STATUS } from "@/constants/http";
import { COMPANY_PATH_PREFIX, GIDDH_STATUS } from "@/constants/giddh-api";
import { REGION, type Region } from "@/constants/regions";
import type { Session } from "@/lib/auth/session-schema";
import { toGiddhTimezone } from "@/lib/formatters/date";
import type { GiddhEnvelope } from "@/types/api";
import { APP_ERROR_CODE } from "@/types/api";

import { appError, fromGiddhResponse } from "./errors";

type QueryValue = string | number | boolean | undefined;

export type GiddhRequest = {
  path: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  query?: Record<string, QueryValue>;
  /** JSON body, or FormData for uploads (Content-Type is then left to fetch). */
  body?: unknown;
  /** Signed-in calls pass the session; login calls pass the region instead. */
  session?: Pick<Session, "sessionId" | "region" | "company" | "branch">;
  region?: Region;
  /** Browser timezone offset in minutes, forwarded as Giddh's `z` param. */
  timezoneOffset?: number;
  headers?: Record<string, string>;
};

const MAX_RETRY_AFTER_SECONDS = 5;

/** API host per region (discovery §3). UK falls back to the default host only if no UK host is configured. */
export function giddhBaseUrl(region: Region): string {
  const env = getServerEnv();
  if (region === REGION.unitedKingdom && env.GIDDH_API_URL_UK) return env.GIDDH_API_URL_UK;
  return env.GIDDH_API_URL;
}

function buildUrl(request: GiddhRequest): URL {
  const region = request.session?.region ?? request.region ?? REGION.india;
  const url = new URL(request.path, giddhBaseUrl(region));
  const params = url.searchParams;
  for (const [key, value] of Object.entries(request.query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  params.set("lang", APP_CONFIG.apiLanguage);
  if (request.timezoneOffset !== undefined)
    params.set("z", toGiddhTimezone(request.timezoneOffset));
  // Decision D4: in branch mode every company call carries the branch. User calls don't.
  const { company, branch } = request.session ?? {};
  const isCompanyCall = request.path.startsWith(COMPANY_PATH_PREFIX);
  if (
    isCompanyCall &&
    company &&
    branch &&
    company.branchCount > 1 &&
    !params.has("branchUniqueName")
  ) {
    params.set("branchUniqueName", branch.uniqueName);
  }
  return url;
}

function buildInit(request: GiddhRequest): RequestInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "cache-control": "no-cache",
    ...request.headers,
  };
  if (request.session) headers[HTTP_HEADER.giddhSession] = request.session.sessionId;
  let body: BodyInit | undefined;
  if (request.body instanceof FormData) {
    body = request.body;
  } else if (request.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(request.body);
  }
  return { method: request.method ?? "GET", headers, body, cache: "no-store" };
}

async function parseEnvelope<T>(response: Response): Promise<GiddhEnvelope<T> | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as GiddhEnvelope<T>;
  } catch {
    return null;
  }
}

function retryDelaySeconds(response: Response): number | null {
  const value = Number(response.headers.get(HTTP_HEADER.retryAfter));
  return Number.isFinite(value) && value > 0 && value <= MAX_RETRY_AFTER_SECONDS ? value : null;
}

/**
 * The single place that talks to Giddh. Returns `body` on success and throws
 * AppError otherwise. Retries once when Giddh asks to (retry-after), like the panel.
 */
export async function giddhRequest<T>(request: GiddhRequest): Promise<T> {
  const url = buildUrl(request);
  let response: Response;
  try {
    response = await fetch(url, buildInit(request));
    const delay = retryDelaySeconds(response);
    if (!response.ok && delay !== null) {
      await new Promise((resolve) => setTimeout(resolve, delay * 1000));
      response = await fetch(url, buildInit(request));
    }
  } catch {
    throw appError(APP_ERROR_CODE.network, undefined, HTTP_STATUS.serviceUnavailable);
  }
  const envelope = await parseEnvelope<T>(response);
  if (!response.ok || envelope?.status !== GIDDH_STATUS.success) {
    throw fromGiddhResponse(response.status, envelope, Boolean(request.session));
  }
  return envelope.body as T;
}

/** Fetches a binary resource (receipt images) with the session, for streaming back to the browser. */
export async function giddhFetchRaw(request: GiddhRequest): Promise<Response> {
  try {
    return await fetch(buildUrl(request), buildInit(request));
  } catch {
    throw appError(APP_ERROR_CODE.network, undefined, HTTP_STATUS.serviceUnavailable);
  }
}
