import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { APP_CONFIG } from "@/config/app";
import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { giddhRequest } from "@/lib/api/giddh-client";
import { appError } from "@/lib/api/errors";
import { errorResponse, timezoneOffsetFrom } from "@/lib/api/route-handler";
import { giddhLoginBodySchema, sessionFromLogin } from "@/lib/auth/login-response";
import { clearPendingTwoFactor, readPendingTwoFactor } from "@/lib/auth/pending-two-factor";
import { writeSession } from "@/lib/auth/session";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

const { minLength, maxLength } = APP_CONFIG.otp;
const requestSchema = z.object({
  oneTimePassword: z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{${minLength},${maxLength}}$`)),
});

/** Finishes two-factor sign-in with POST /v2/verify-number (discovery A4). */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const pending = await readPendingTwoFactor();
    if (!pending) {
      throw appError(
        APP_ERROR_CODE.unauthorized,
        messages.auth.verifyExpired,
        HTTP_STATUS.unauthorized,
      );
    }
    const parsed = requestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
    }
    const body = await giddhRequest<unknown>({
      path: GIDDH_API.verifyOtp(),
      method: "POST",
      // countryCode as a string, as in the test docs (discovery D-2).
      body: {
        countryCode: pending.countryCode,
        mobileNumber: pending.mobileNumber,
        oneTimePassword: parsed.data.oneTimePassword,
      },
      region: pending.region,
      timezoneOffset: timezoneOffsetFrom(request),
    });
    const session = sessionFromLogin(giddhLoginBodySchema.parse(body));
    await writeSession({ ...session, region: pending.region });
    await clearPendingTwoFactor();
    return new NextResponse(null, { status: HTTP_STATUS.noContent });
  } catch (error) {
    return errorResponse(error);
  }
}
