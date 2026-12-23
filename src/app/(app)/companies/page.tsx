import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { CompanyPicker } from "@/features/companies/components/company-picker";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.companies.title };

/** Company selection (C1). First stop after sign-in. */
export default function CompaniesPage() {
  return (
    <>
      <PageHeader title={messages.companies.title} hint={messages.companies.hint} />
      <CompanyPicker />
    </>
  );
}
