import "server-only";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { appError } from "@/lib/api/errors";
import { giddhRequest } from "@/lib/api/giddh-client";
import type { HandlerContext } from "@/lib/api/route-handler";
import type { Session } from "@/lib/auth/session-schema";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

import { type Branch, type Company, parseBranches, parseCompanies } from "./schema";

type Context = Pick<HandlerContext<unknown>, "session" | "timezoneOffset">;

/** The selected company, or a clear error when none is selected yet. */
export function selectedCompany(session: Session): NonNullable<Session["company"]> {
  if (session.company) return session.company;
  throw appError(APP_ERROR_CODE.validation, messages.companies.selectFirst, HTTP_STATUS.badRequest);
}

/**
 * The screen says which company and branch it is showing. Another tab may have
 * switched since, so refuse instead of answering for a different company (D12).
 */
export function assertWorkspace(
  session: Session,
  shown: { company: string; branch: string },
): NonNullable<Session["company"]> {
  const company = selectedCompany(session);
  if (shown.company !== company.uniqueName || shown.branch !== (session.branch?.uniqueName ?? "")) {
    throw appError(APP_ERROR_CODE.validation, messages.claims.companyChanged, HTTP_STATUS.conflict);
  }
  return company;
}

export async function fetchCompanies({ session, timezoneOffset }: Context): Promise<Company[]> {
  return parseCompanies(
    await giddhRequest<unknown>({
      path: GIDDH_API.companies(session.user.uniqueName),
      session,
      timezoneOffset,
    }),
  );
}

export async function fetchBranches({ session, timezoneOffset }: Context): Promise<Branch[]> {
  return parseBranches(
    await giddhRequest<unknown>({
      path: GIDDH_API.branches(selectedCompany(session).uniqueName),
      // Empty on purpose: list every branch, not only the selected one (API guide #8).
      query: { branchUniqueName: "" },
      session,
      timezoneOffset,
    }),
  );
}
