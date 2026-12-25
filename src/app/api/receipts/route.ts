import { NextResponse } from "next/server";

import { HTTP_STATUS } from "@/constants/http";
import { uploadReceipt } from "@/features/claims/server";
import { withSession } from "@/lib/api/route-handler";

/** Uploads one receipt photo (multipart field `file`) and answers its id. */
export const POST = withSession(async (context) =>
  NextResponse.json(await uploadReceipt(context), { status: HTTP_STATUS.created }),
);
