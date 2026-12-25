import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_HEADER } from "@/constants/http";
import { DEFAULT_REGION } from "@/constants/regions";
import { giddhRequest } from "@/lib/api/giddh-client";
import { errorResponse, parseJsonBody, timezoneOffsetFrom } from "@/lib/api/route-handler";
import { finishLogin } from "@/lib/auth/finish-login";
import type { GoogleLoginResult } from "@/lib/auth/google-account-schema";
import { fetchGoogleAccount, toGoogleAccount } from "@/lib/auth/google-profile";
import { parseLoginBody } from "@/lib/auth/login-response";

const requestSchema = z.object({ accessToken: z.string().trim().min(1) });

/**
 * Feature A1: Google gave the browser an access token. Giddh checks it at
 * `GET v2/signup-with-google` with the token in the `Access-Token` header, as the
 * Giddh panel and the mobile app call it (discovery D-1), and answers like any
 * other sign-in: a session, or "verify your mobile first".
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const { accessToken } = await parseJsonBody(request, requestSchema);
    // Q4 (region before login) is open, so sign-in uses the default region.
    const region = DEFAULT_REGION;
    const [body, profile] = await Promise.all([
      giddhRequest<unknown>({
        path: GIDDH_API.googleLogin(),
        method: "GET",
        headers: { [HTTP_HEADER.giddhAccessToken]: accessToken },
        region,
        timezoneOffset: timezoneOffsetFrom(request),
      }),
      fetchGoogleAccount(accessToken),
    ]);
    const login = parseLoginBody(body);
    const result = await finishLogin(login, region);
    // Without Google's answer, the person Giddh signed in is who to remember.
    const account = profile ?? (login.kind === "session" ? toGoogleAccount(login.body.user) : null);
    return NextResponse.json({ ...result, account } satisfies GoogleLoginResult);
  } catch (error) {
    return errorResponse(error);
  }
}
