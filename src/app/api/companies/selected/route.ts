import { NextResponse } from "next/server";

import { HTTP_STATUS } from "@/constants/http";
import { selectionSchema } from "@/features/companies/schema";
import { fetchCompanies } from "@/features/companies/server";
import { appError } from "@/lib/api/errors";
import { parseJsonBody, withSession } from "@/lib/api/route-handler";
import { writeSession } from "@/lib/auth/session";
import { toPublicSession } from "@/lib/auth/session-schema";
import { APP_ERROR_CODE } from "@/types/api";

/** Selects a company. It must be in the user's own list; the branch is chosen again. */
export const PUT = withSession(async (context) => {
  const { uniqueName } = await parseJsonBody(context.request, selectionSchema);
  const company = (await fetchCompanies(context)).find((item) => item.uniqueName === uniqueName);
  if (!company) throw appError(APP_ERROR_CODE.notFound, undefined, HTTP_STATUS.notFound);
  const session = { ...context.session, company, branch: undefined };
  await writeSession(session);
  return NextResponse.json(toPublicSession(session));
});
