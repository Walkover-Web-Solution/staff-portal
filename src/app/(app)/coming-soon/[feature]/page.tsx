import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { SoonBadge } from "@/components/shared/soon-badge";
import { PLANNED, toPlanned } from "@/constants/planned";
import { ROUTES } from "@/constants/routes";
import { PlannedScreen } from "@/features/planned/components/planned-screen";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.plannedPage.title };

/** Built ahead of time, so they also open offline. */
export function generateStaticParams() {
  return Object.values(PLANNED).map((feature) => ({ feature }));
}

/** A part of the portal that is designed and not working yet. */
export default async function ComingSoonPage({ params }: PageProps<"/coming-soon/[feature]">) {
  const feature = toPlanned((await params).feature);
  if (!feature) notFound();
  const { name, hint } = messages.planned[feature];
  return (
    <div className="max-w-5xl">
      <PageHeader
        title={name}
        badge={<SoonBadge />}
        hint={hint}
        back={{ href: ROUTES.pettyCash, label: messages.plannedPage.back }}
      />
      <PlannedScreen feature={feature} />
    </div>
  );
}
