import { Suspense } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { getBrandConfig } from "@/config/brand";
import { TEST_IDS } from "@/constants/test-ids";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { requireSession } from "@/lib/auth/require-session";
import { formatMessage, messages } from "@/messages";

/** Signed-in shell. The session check streams inside Suspense (Cache Components). */
async function SessionGate({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <>{children}</>;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  const appName = formatMessage(messages.app.name, { brandName: getBrandConfig().brandName });
  return (
    <>
      <header data-testid={TEST_IDS.appHeader} className="border-b">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2">
          <span className="font-semibold">{appName}</span>
          <LogoutButton />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <Suspense fallback={<LoadingState />}>
          <SessionGate>{children}</SessionGate>
        </Suspense>
      </main>
    </>
  );
}
