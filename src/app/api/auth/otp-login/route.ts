import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { DEFAULT_REGION } from "@/constants/regions";
import { giddhRequest } from "@/lib/api/giddh-client";
import { appError } from "@/lib/api/errors";
import { errorResponse, timezoneOffsetFrom } from "@/lib/api/route-handler";
import { type OtpLoginResult, parseLoginBody, sessionFromLogin } from "@/lib/auth/login-response";
import { clearPendingTwoFactor, writePendingTwoFactor } from "@/lib/auth/pending-two-factor";
import { writeSession } from "@/lib/auth/session";
import { APP_ERROR_CODE } from "@/types/api";

const requestSchema = z.object({ accessToken: z.string().trim().min(1) });

/**
 * Decision D2: the MSG91 widget verified the user in the browser and gave us
 * its access token. Giddh's v2/auth-login (as the Giddh test panel calls it) turns it into a session, or asks for 2FA.
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const parsed = requestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
    }
    // Q4 (region before login) is open, so sign-in uses the default region.
    const region = DEFAULT_REGION;
    const body = await giddhRequest<unknown>({
      path: GIDDH_API.otpLogin(),
      method: "POST",
      body: { accessToken: parsed.data.accessToken },
      region,
      timezoneOffset: timezoneOffsetFrom(request),
    });
    const login = parseLoginBody(body);
    if (login.kind === "twoFactor") {
      await writePendingTwoFactor({
        mobileNumber: login.body.contactNumber,
        countryCode: login.body.countryCode,
        region,
      });
      return NextResponse.json({ next: "verify" } satisfies OtpLoginResult);
    }
    await clearPendingTwoFactor();
    await writeSession(sessionFromLogin(login.body));
    return NextResponse.json({ next: "home" } satisfies OtpLoginResult);
  } catch (error) {
    return errorResponse(error);
  }
}
