import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { CLAIM_TYPE } from "@/constants/claims";
import { NewClaimScreen } from "@/features/claims/components/new-claim-form";
import { toClaimType } from "@/features/claims/create-schema";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.claimType.title };

/** Both forms are built ahead of time, so they also open offline. */
export function generateStaticParams() {
  return Object.values(CLAIM_TYPE).map((type) => ({ type }));
}

/** New expense or income claim (F7). */
export default async function NewClaimPage({ params }: PageProps<"/petty-cash/new/[type]">) {
  const type = toClaimType((await params).type);
  if (!type) notFound();
  return (
    <>
      <PageHeader title={messages.newClaim.titles[type]} hint={messages.newClaim.hint} />
      <NewClaimScreen type={type} />
    </>
  );
}
