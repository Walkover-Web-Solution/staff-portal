import { NextResponse } from "next/server";

import { withSession } from "@/lib/api/route-handler";
import { toPublicSession } from "@/lib/auth/session-schema";

/** Who is signed in, and which company and branch are selected. */
export const GET = withSession(async ({ session }) => NextResponse.json(toPublicSession(session)));
