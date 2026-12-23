import "server-only";

import { redirect } from "next/navigation";

import { ROUTES } from "@/constants/routes";
import { requireSession } from "@/lib/auth/require-session";

import { needsBranch } from "./schema";

/** Pages that need a company send the user to pick one first. */
export async function requireCompany() {
  const session = await requireSession();
  if (!session.company) redirect(ROUTES.companies);
  return { session, company: session.company };
}

/** Pages that show company data also need a branch when the company has several. */
export async function requireWorkspace(): Promise<void> {
  const { session, company } = await requireCompany();
  if (needsBranch(company) && !session.branch) redirect(ROUTES.branches);
}
