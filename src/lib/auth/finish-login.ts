import "server-only";

import type { Region } from "@/constants/regions";

import { type OtpLoginResult, type parseLoginBody, sessionFromLogin } from "./login-response";
import { clearPendingTwoFactor, writePendingTwoFactor } from "./pending-two-factor";
import { writeSession } from "./session";

/**
 * The end of every way of signing in: Giddh answered with a session, which we
 * seal into the cookie, or with "verify your mobile first", which starts the code step.
 */
export async function finishLogin(
  login: ReturnType<typeof parseLoginBody>,
  region: Region,
): Promise<OtpLoginResult> {
  if (login.kind === "twoFactor") {
    await writePendingTwoFactor({
      mobileNumber: login.body.contactNumber,
      countryCode: login.body.countryCode,
      region,
    });
    return { next: "verify" };
  }
  await clearPendingTwoFactor();
  await writeSession(sessionFromLogin(login.body));
  return { next: "home" };
}
