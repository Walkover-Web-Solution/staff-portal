import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { ClaimsScreen } from "@/features/claims/components/claims-screen";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.home.title };

/**
 * Claims list (P1). The company name and claims are fetched in the browser, so
 * the page the service worker may cache holds no private data (D7).
 */
export default function PettyCashPage() {
  return (
    <>
      <PageHeader
        title={messages.home.title}
        hint={messages.home.hint}
        action={
          <Button asChild className="min-h-touch">
            <Link href={ROUTES.chooseClaimType} data-testid={TEST_IDS.newClaim}>
              <Plus aria-hidden />
              {messages.home.newClaim}
            </Link>
          </Button>
        }
      />
      <ClaimsScreen />
    </>
  );
}
