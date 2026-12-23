import { NextResponse } from "next/server";

import { APP_CONFIG } from "@/config/app";
import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { claimsQuerySchema, parseClaimsPage } from "@/features/claims/schema";
import { selectedCompany } from "@/features/companies/server";
import { appError } from "@/lib/api/errors";
import { giddhRequest } from "@/lib/api/giddh-client";
import { withSession } from "@/lib/api/route-handler";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

/** The signed-in user's own claims (P1), one page at a time. */
export const GET = withSession(async ({ request, session, timezoneOffset }) => {
  const query = claimsQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) {
    throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
  }
  const { company, branch, from, to, page } = query.data;
  const selected = selectedCompany(session);
  // Another tab may have switched company; never show one company's claims under another's name.
  if (company !== selected.uniqueName || branch !== (session.branch?.uniqueName ?? "")) {
    throw appError(APP_ERROR_CODE.validation, messages.claims.companyChanged, HTTP_STATUS.conflict);
  }
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.claims(selected.uniqueName),
    method: "POST",
    query: { page, count: APP_CONFIG.claimsPageSize },
    body: { from, to },
    session,
    timezoneOffset,
  });
  return NextResponse.json(parseClaimsPage(body));
});
