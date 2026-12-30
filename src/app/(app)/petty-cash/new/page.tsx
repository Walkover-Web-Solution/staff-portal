import type { Metadata } from "next";

import { NarrowPage } from "@/components/shared/narrow-page";
import { PageHeader } from "@/components/shared/page-header";
import { RaiseScreen } from "@/features/claims/components/raise-tiles";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.claimType.title };

/** What to raise (F6). The side menu offers the same on a wide screen. */
export default function ChooseClaimTypePage() {
  return (
    <NarrowPage>
      <PageHeader title={messages.claimType.title} hint={messages.claimType.hint} />
      <RaiseScreen />
    </NarrowPage>
  );
}
