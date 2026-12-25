import { NextResponse } from "next/server";

import { APP_CONFIG } from "@/config/app";
import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { createClaimSchema } from "@/features/claims/create-schema";
import { claimsQuerySchema, parseClaimsPage } from "@/features/claims/schema";
import { createClaim } from "@/features/claims/server";
import { assertWorkspace } from "@/features/companies/server";
import { appError } from "@/lib/api/errors";
import { giddhRequest } from "@/lib/api/giddh-client";
import { logServerError } from "@/lib/api/log";
import { parseJsonBody, withSession } from "@/lib/api/route-handler";
import { APP_ERROR_CODE } from "@/types/api";

/** The signed-in user's claims (P1), one page at a time. */
export const GET = withSession(async ({ request, session, timezoneOffset }) => {
  const query = claimsQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) {
    throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
  }
  const { from, to, page } = query.data;
  const company = assertWorkspace(session, query.data);
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.claims(company.uniqueName),
    method: "POST",
    query: { page, count: APP_CONFIG.claimsPageSize },
    body: { from, to },
    session,
    timezoneOffset,
  });
  const skipped = (error: unknown) => logServerError("claims list row", error);
  return NextResponse.json(parseClaimsPage(body, skipped));
});

/** Creates an expense or income claim (P2). It waits for approval in the Giddh panel. */
export const POST = withSession(async (context) => {
  const input = await parseJsonBody(context.request, createClaimSchema);
  await createClaim(context, input);
  return new NextResponse(null, { status: HTTP_STATUS.noContent });
});
