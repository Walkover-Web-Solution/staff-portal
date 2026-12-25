import type { Metadata } from "next";

import { BrandLogo } from "@/components/shared/brand-logo";
import { PageHeader } from "@/components/shared/page-header";
import { messages } from "@/messages";

import { RetryButton } from "./retry-button";

export const metadata: Metadata = { title: messages.offline.title };

/** Precached by the service worker and shown when a page can't load offline. */
export default function OfflinePage() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-10"
    >
      <BrandLogo className="size-12 rounded-xl" />
      <PageHeader title={messages.offline.title} hint={messages.offline.hint} />
      <RetryButton />
    </main>
  );
}
