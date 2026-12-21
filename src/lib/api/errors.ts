import { HTTP_STATUS } from "@/constants/http";
import { GIDDH_ERROR_CODE } from "@/constants/giddh-api";
import { messages } from "@/messages";
import type { AppErrorBody, AppErrorCode, GiddhEnvelope } from "@/types/api";
import { APP_ERROR_CODE } from "@/types/api";

/** The one error type the app throws and catches. `message` is safe to show. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly status: number = HTTP_STATUS.serverError,
  ) {
    super(message);
    this.name = "AppError";
  }

  toBody(): AppErrorBody {
    return { error: { code: this.code, message: this.message } };
  }
}

const DEFAULT_MESSAGE: Record<AppErrorCode, string> = {
  unauthorized: messages.errors.unauthorized,
  network: messages.errors.network,
  server: messages.errors.server,
  not_found: messages.errors.notFound,
  validation: messages.common.genericError,
  unknown: messages.common.genericError,
};

export function appError(code: AppErrorCode, message?: string, status?: number): AppError {
  return new AppError(code, message || DEFAULT_MESSAGE[code], status);
}

/**
 * Maps a failed Giddh response to an AppError.
 * 401 or SESSION_EXPIRED_OR_INVALID ends the session; 5xx hides server details;
 * anything else shows Giddh's own message, as the mobile app does.
 * Sign-in calls have no session yet, so their 401 ("Invalid access token
 * provided.") is a sign-in failure with Giddh's message, not an ended session.
 */
export function fromGiddhResponse(
  status: number,
  envelope: Partial<GiddhEnvelope<unknown>> | null,
  hasSession = true,
): AppError {
  const sessionEnded =
    status === HTTP_STATUS.unauthorized || envelope?.code === GIDDH_ERROR_CODE.sessionExpired;
  if (sessionEnded && hasSession) {
    return appError(APP_ERROR_CODE.unauthorized, undefined, HTTP_STATUS.unauthorized);
  }
  if (status >= HTTP_STATUS.serverError) {
    return appError(APP_ERROR_CODE.server, undefined, status);
  }
  if (status === HTTP_STATUS.notFound) {
    return appError(APP_ERROR_CODE.notFound, envelope?.message, status);
  }
  return appError(APP_ERROR_CODE.validation, envelope?.message, status || HTTP_STATUS.badRequest);
}

export function isAppErrorBody(value: unknown): value is AppErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as AppErrorBody).error?.code === "string"
  );
}
