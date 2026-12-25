import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { ClaimTypeList } from "@/features/claims/components/claim-type-list";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.claimType.title };

/** Expense or income? (F6) */
export default function ChooseClaimTypePage() {
  return (
    <>
      <PageHeader title={messages.claimType.title} hint={messages.claimType.hint} />
      <ClaimTypeList />
    </>
  );
}
