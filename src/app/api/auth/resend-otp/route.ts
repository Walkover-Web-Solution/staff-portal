import { NextResponse } from "next/server";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { giddhRequest } from "@/lib/api/giddh-client";
import { appError } from "@/lib/api/errors";
import { errorResponse } from "@/lib/api/route-handler";
import { readPendingTwoFactor } from "@/lib/auth/pending-two-factor";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

/** Sends a new two-factor code with POST /generate-otp (discovery A5). */
export async function POST(): Promise<Response> {
  try {
    const pending = await readPendingTwoFactor();
    if (!pending) {
      throw appError(
        APP_ERROR_CODE.unauthorized,
        messages.auth.verifyExpired,
        HTTP_STATUS.unauthorized,
      );
    }
    await giddhRequest<unknown>({
      path: GIDDH_API.resendOtp(),
      method: "POST",
      body: { countryCode: pending.countryCode, mobileNumber: pending.mobileNumber },
      region: pending.region,
    });
    return new NextResponse(null, { status: HTTP_STATUS.noContent });
  } catch (error) {
    return errorResponse(error);
  }
}
