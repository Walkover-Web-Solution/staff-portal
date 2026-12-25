import { NextResponse } from "next/server";

import { HTTP_STATUS } from "@/constants/http";
import { toClaimType } from "@/features/claims/create-schema";
import { fetchLineItemAccounts } from "@/features/claims/server";
import { appError } from "@/lib/api/errors";
import { withSession } from "@/lib/api/route-handler";
import { APP_ERROR_CODE } from "@/types/api";

/** Accounts for the line items of an expense or income claim. */
export const GET = withSession(async (context) => {
  const type = toClaimType(context.request.nextUrl.searchParams.get("type") ?? "");
  if (!type) throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
  return NextResponse.json(await fetchLineItemAccounts(context, type));
});
