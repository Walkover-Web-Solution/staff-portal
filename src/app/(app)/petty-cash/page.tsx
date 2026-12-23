import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { ClaimsScreen } from "@/features/claims/components/claims-screen";
import { requireWorkspace } from "@/features/companies/guards";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.home.title };

/**
 * Claims list (P1). The company name and claims are fetched in the browser, so
 * the page the service worker may cache holds no private data (D7).
 */
export default async function PettyCashPage() {
  await requireWorkspace();
  return (
    <>
      <PageHeader title={messages.home.title} hint={messages.home.hint} />
      <ClaimsScreen />
    </>
  );
}
