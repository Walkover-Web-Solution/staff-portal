import type { Metadata } from "next";

import { NarrowPage } from "@/components/shared/narrow-page";
import { PageHeader } from "@/components/shared/page-header";
import { BranchPicker } from "@/features/companies/components/branch-picker";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.branches.title };

/** Branch selection (C2), only for companies with more than one branch. */
export default function BranchesPage() {
  return (
    <NarrowPage>
      <PageHeader title={messages.branches.title} hint={messages.branches.hint} />
      <BranchPicker />
    </NarrowPage>
  );
}
