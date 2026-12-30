import type { Metadata } from "next";

import { TEST_IDS } from "@/constants/test-ids";
import { ClaimsScreen } from "@/features/claims/components/claims-screen";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.home.pageTitle };

/**
 * Home: spending and the claims raised so far (P1). The claims are fetched in
 * the browser, so the page the service worker may cache holds no private data (D7).
 */
export default function PettyCashPage() {
  return (
    <>
      {/* The side menu already says where you are, so the title is for screen readers. */}
      <h1 data-testid={TEST_IDS.pageTitle} className="sr-only">
        {messages.home.title}
      </h1>
      <ClaimsScreen />
    </>
  );
}
