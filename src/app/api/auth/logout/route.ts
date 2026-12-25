import { NextResponse } from "next/server";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { giddhRequest } from "@/lib/api/giddh-client";
import { clearSession, readSession } from "@/lib/auth/session";

/** Ends the Giddh session and always clears our cookies, even if Giddh fails (mobile parity). */
export async function POST(): Promise<Response> {
  const session = await readSession();
  if (session) {
    await giddhRequest({
      path: GIDDH_API.logout(session.user.uniqueName),
      method: "DELETE",
      session,
    }).catch(() => undefined);
  }
  await clearSession();
  return new NextResponse(null, { status: HTTP_STATUS.noContent });
}
