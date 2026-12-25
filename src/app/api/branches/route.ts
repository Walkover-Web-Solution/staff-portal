import { NextResponse } from "next/server";

import { fetchBranches } from "@/features/companies/server";
import { withSession } from "@/lib/api/route-handler";

/** Branches of the selected company (C2). */
export const GET = withSession(async (context) => NextResponse.json(await fetchBranches(context)));
