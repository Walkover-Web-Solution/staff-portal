import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { NarrowPage } from "@/components/shared/narrow-page";
import { PageHeader } from "@/components/shared/page-header";
import { ClaimDetailsScreen } from "@/features/claims/components/claim-details";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.claimDetails.title };

/**
 * One claim, read-only (F9). The page is the same for every claim: which one
 * is read from the address in the browser, and the claim itself from the
 * lists already loaded.
 */
export default function ClaimPage() {
  return (
    <NarrowPage>
      <PageHeader title={messages.claimDetails.title} hint={messages.claimDetails.hint} />
      <Suspense fallback={<LoadingState />}>
        <ClaimDetailsScreen />
      </Suspense>
    </NarrowPage>
  );
}
