import { NextResponse } from "next/server";
import { z } from "zod";

import { GIDDH_API } from "@/constants/giddh-api";
import { selectedCompany } from "@/features/companies/server";
import { giddhRequest } from "@/lib/api/giddh-client";
import { withSession } from "@/lib/api/route-handler";
import type { FinancialYear } from "@/lib/formatters/date-range";

const bodySchema = z.object({
  financialYears: z.array(
    z.object({ financialYearStarts: z.string(), financialYearEnds: z.string() }),
  ),
});

/** Financial years of the selected company (C3), for the "financial year to date" shortcut. */
export const GET = withSession(async ({ session, timezoneOffset }) => {
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.financialYears(selectedCompany(session).uniqueName),
    session,
    timezoneOffset,
  });
  const years: FinancialYear[] = bodySchema.parse(body).financialYears.map((year) => ({
    starts: year.financialYearStarts,
    ends: year.financialYearEnds,
  }));
  return NextResponse.json(years);
});
