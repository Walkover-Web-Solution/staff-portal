import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { BranchPicker } from "@/features/companies/components/branch-picker";
import { requireCompany } from "@/features/companies/guards";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.branches.title };

/** Branch selection (C2), only for companies with more than one branch. */
export default async function BranchesPage() {
  await requireCompany();
  return (
    <>
      <PageHeader title={messages.branches.title} hint={messages.branches.hint} />
      <BranchPicker />
    </>
  );
}
