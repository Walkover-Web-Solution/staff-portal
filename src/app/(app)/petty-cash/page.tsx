import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.home.title };

/** Claim list arrives with feature C1. */
export default function PettyCashPage() {
  return <PageHeader title={messages.home.title} hint={messages.home.hint} />;
}
