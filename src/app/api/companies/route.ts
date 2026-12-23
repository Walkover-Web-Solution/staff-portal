import { NextResponse } from "next/server";

import { fetchCompanies } from "@/features/companies/server";
import { withSession } from "@/lib/api/route-handler";

/** Companies the signed-in user can open (C1). */
export const GET = withSession(async (context) => NextResponse.json(await fetchCompanies(context)));
