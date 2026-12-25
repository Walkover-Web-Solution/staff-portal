import { NextResponse } from "next/server";

import { fetchPaymentModes } from "@/features/claims/server";
import { withSession } from "@/lib/api/route-handler";

/** Accounts a claim can be paid from, for the selected company. */
export const GET = withSession(async (context) =>
  NextResponse.json(await fetchPaymentModes(context)),
);
