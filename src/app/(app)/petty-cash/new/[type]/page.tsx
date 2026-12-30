import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { CLAIM_TYPE } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { NewClaimScreen } from "@/features/claims/components/new-claim-form";
import { toClaimType } from "@/features/claims/create-schema";
import { WorkspaceName } from "@/features/companies/components/workspace-name";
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
    <div className="max-w-5xl">
      <PageHeader
        title={messages.newClaim.titles[type]}
        hint={<WorkspaceName />}
        back={{ href: ROUTES.pettyCash, label: messages.home.back }}
      />
      {/* The form reads the address in the browser: it may name a claim to correct. */}
      <Suspense fallback={<LoadingState />}>
        <NewClaimScreen type={type} />
      </Suspense>
    </div>
  );
}
