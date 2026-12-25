import { NextResponse } from "next/server";

import { HTTP_STATUS } from "@/constants/http";
import { selectionSchema } from "@/features/companies/schema";
import { fetchBranches } from "@/features/companies/server";
import { appError } from "@/lib/api/errors";
import { parseJsonBody, withSession } from "@/lib/api/route-handler";
import { writeSession } from "@/lib/auth/session";
import { toPublicSession } from "@/lib/auth/session-schema";
import { APP_ERROR_CODE } from "@/types/api";

/** Selects a branch of the selected company. Company calls then carry it (D4). */
export const PUT = withSession(async (context) => {
  const { uniqueName } = await parseJsonBody(context.request, selectionSchema);
  const branch = (await fetchBranches(context)).find((item) => item.uniqueName === uniqueName);
  if (!branch) throw appError(APP_ERROR_CODE.notFound, undefined, HTTP_STATUS.notFound);
  const session = { ...context.session, branch };
  await writeSession(session);
  return NextResponse.json(toPublicSession(session));
});
