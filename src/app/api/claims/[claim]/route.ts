import { NextResponse } from "next/server";

import { GIDDH_API } from "@/constants/giddh-api";
import { parseClaimRecord } from "@/features/claims/record";
import { workspaceFromQuery } from "@/features/claims/server";
import { AppError } from "@/lib/api/errors";
import { giddhRequest } from "@/lib/api/giddh-client";
import { logServerError } from "@/lib/api/log";
import { withSession } from "@/lib/api/route-handler";

/**
 * One claim in full, or null when Giddh does not give it to this person (Q8:
 * the call is documented for admins). A refusal is an answer here, never the
 * end of the session: the list, which every page also asks for, decides that.
 */
export const GET = withSession<{ claim: string }>(async (context) => {
  const { company } = workspaceFromQuery(context);
  try {
    const body = await giddhRequest<unknown>({
      path: GIDDH_API.claim(company, context.params.claim),
      session: context.session,
      timezoneOffset: context.timezoneOffset,
    });
    return NextResponse.json(parseClaimRecord(body));
  } catch (error) {
    if (!(error instanceof AppError)) logServerError("claim record", error);
    return NextResponse.json(null);
  }
});
