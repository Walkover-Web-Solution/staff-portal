import { APP_CONFIG } from "@/config/app";
import { GIDDH_STATUS } from "@/constants/giddh-api";
import { HTTP_HEADER } from "@/constants/http";
import { REGION, type Region } from "@/constants/regions";
import type { Session } from "@/lib/auth/session-schema";
import { toGiddhTimezone } from "@/lib/formatters/date";
import type { GiddhEnvelope } from "@/types/api";
import { APP_ERROR_CODE } from "@/types/api";

import { appError, fromGiddhResponse } from "./errors";

/** Fired when Giddh says the session ended; the app shell signs out. */
export const SESSION_ENDED_EVENT = "pc:session-ended";

/** Giddh API hosts, from env through the server (decision D12). */
export type GiddhHosts = { apiUrl: string; apiUrlUk?: string | undefined };

type QueryValue = string | number | boolean | undefined;

export type GiddhRequest = {
  path: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  query?: Record<string, QueryValue>;
  /** JSON body, or FormData for uploads (Content-Type is then left to fetch). */
  body?: unknown;
  /** Signed-in calls pass the session; sign-in calls pass the region instead. */
  session?: Pick<Session, "sessionId" | "region" | "company" | "branch">;
  region?: Region;
  signal?: AbortSignal;
  /** Don't announce an ended session (logout ends it on purpose). */
  quiet?: boolean;
};

export type GiddhClient = { request<T>(request: GiddhRequest): Promise<T> };

/** API host per region (discovery §3). UK uses the default host when no UK host is set. */
export function giddhBaseUrl(hosts: GiddhHosts, region: Region): string {
  if (region === REGION.unitedKingdom && hosts.apiUrlUk) return hosts.apiUrlUk;
  return hosts.apiUrl;
}

/** Every call carries lang and z; company calls in branch mode carry the branch (D4). */
export function buildGiddhUrl(
  hosts: GiddhHosts,
  request: GiddhRequest,
  timezoneOffset = new Date().getTimezoneOffset(),
): URL {
  const region = request.session?.region ?? request.region ?? REGION.india;
  const url = new URL(request.path, giddhBaseUrl(hosts, region));
  const params = url.searchParams;
  for (const [key, value] of Object.entries(request.query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  params.set("lang", APP_CONFIG.apiLanguage);
  params.set("z", toGiddhTimezone(timezoneOffset));
  const { company, branch } = request.session ?? {};
  if (company && branch && company.branchCount > 1 && !params.has("branchUniqueName")) {
    params.set("branchUniqueName", branch.uniqueName);
  }
  return url;
}

function buildInit(request: GiddhRequest): RequestInit {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (request.session) headers[HTTP_HEADER.giddhSession] = request.session.sessionId;
  let body: BodyInit | undefined;
  if (request.body instanceof FormData) {
    body = request.body;
  } else if (request.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(request.body);
  }
  return {
    method: request.method ?? "GET",
    headers,
    body,
    signal: request.signal,
    cache: "no-store",
    credentials: "omit",
  };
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

/**
 * The browser's only Giddh client (decision D12). Feature services call it;
 * pages and components never call fetch. Returns `body` on success and throws
 * AppError otherwise. Never retries: an MSG91 sign-in token works once (D2).
 */
export function createGiddhClient(hosts: GiddhHosts): GiddhClient {
  return {
    async request<T>(request: GiddhRequest): Promise<T> {
      let response: Response;
      try {
        response = await fetch(buildGiddhUrl(hosts, request), buildInit(request));
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        throw appError(APP_ERROR_CODE.network, undefined, 0);
      }
      const envelope = await parseEnvelope<T>(response);
      if (!response.ok || envelope?.status !== GIDDH_STATUS.success) {
        const error = fromGiddhResponse(response.status, envelope, Boolean(request.session));
        if (error.code === APP_ERROR_CODE.unauthorized && !request.quiet) {
          window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
        }
        throw error;
      }
      return envelope.body as T;
    },
  };
}
