import "server-only";

import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import type { ZodType } from "zod";

import { HTTP_HEADER, HTTP_STATUS } from "@/constants/http";
import { renewIfNeeded } from "@/lib/auth/renew-session";
import { clearSession, isExpired, readSession } from "@/lib/auth/session";
import type { Session } from "@/lib/auth/session-schema";
import { APP_ERROR_CODE } from "@/types/api";

import { AppError, appError } from "./errors";
import { logServerError } from "./log";

export type HandlerContext<P> = {
  request: NextRequest;
  session: Session;
  params: P;
  /** Browser timezone offset to forward to Giddh. */
  timezoneOffset: number | undefined;
};

export function timezoneOffsetFrom(request: NextRequest): number | undefined {
  const value = request.headers.get(HTTP_HEADER.timezoneOffset);
  const parsed = value === null ? Number.NaN : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Reads and validates a JSON body, or throws a 400. */
export async function parseJsonBody<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (parsed.success) return parsed.data;
  throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
}

/** Turns any thrown value into our JSON error. An ended session also clears cookies. */
export async function errorResponse(error: unknown, scope = "api"): Promise<NextResponse> {
  if (!(error instanceof AppError)) logServerError(scope, error);
  const appErr = error instanceof AppError ? error : appError(APP_ERROR_CODE.unknown);
  if (appErr.code === APP_ERROR_CODE.unauthorized) await clearSession();
  return NextResponse.json(appErr.toBody(), { status: appErr.status });
}

/**
 * Wraps a BFF route that needs a signed-in user: checks the session,
 * renews it when due (D3) and maps errors. Every authenticated route uses this.
 */
export function withSession<P = Record<string, never>>(
  handler: (context: HandlerContext<P>) => Promise<Response>,
) {
  return async (request: NextRequest, segment: { params: Promise<P> }): Promise<Response> => {
    try {
      const stored = await readSession();
      if (!stored || isExpired(stored)) {
        throw appError(APP_ERROR_CODE.unauthorized, undefined, HTTP_STATUS.unauthorized);
      }
      const session = await renewIfNeeded(stored);
      return await handler({
        request,
        session,
        params: await segment.params,
        timezoneOffset: timezoneOffsetFrom(request),
      });
    } catch (error) {
      // Next's own signals (such as "this route needs a request") are not our errors.
      unstable_rethrow(error);
      return errorResponse(error, `${request.method} ${request.nextUrl.pathname}`);
    }
  };
}
