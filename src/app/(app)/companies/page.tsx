import type { Metadata } from "next";

import { NarrowPage } from "@/components/shared/narrow-page";
import { PageHeader } from "@/components/shared/page-header";
import { CompanyPicker } from "@/features/companies/components/company-picker";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.companies.title };

/** Company selection (C1). First stop after sign-in. */
export default function CompaniesPage() {
  return (
    <NarrowPage>
      <PageHeader title={messages.companies.title} hint={messages.companies.hint} />
      <CompanyPicker />
    </NarrowPage>
  );
}
