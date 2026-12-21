import { Suspense } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { getBrandConfig } from "@/config/brand";
import { getClientConfig } from "@/config/client-config";
import { TEST_IDS } from "@/constants/test-ids";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { SessionGate } from "@/features/auth/components/session-gate";
import { GiddhClientProvider } from "@/lib/api";
import { formatMessage, messages } from "@/messages";

const MAIN_CLASS = "mx-auto w-full max-w-2xl flex-1 px-4 py-6";

/** Reads the Giddh host at request time, inside Suspense (Cache Components rule, D12). */
async function SignedInShell({ children }: { children: React.ReactNode }) {
  const { giddh } = await getClientConfig();
  const appName = formatMessage(messages.app.name, { brandName: getBrandConfig().brandName });
  return (
    <GiddhClientProvider apiUrl={giddh.apiUrl} apiUrlUk={giddh.apiUrlUk}>
      <header data-testid={TEST_IDS.appHeader} className="border-b">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2">
          <span className="font-semibold">{appName}</span>
          <LogoutButton />
        </div>
      </header>
      <main id="main" className={MAIN_CLASS}>
        <SessionGate>{children}</SessionGate>
      </main>
    </GiddhClientProvider>
  );
}

/** Signed-in shell. The session check runs in the browser (SessionGate, D12). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense
      fallback={
        <main id="main" className={MAIN_CLASS}>
          <LoadingState />
        </main>
      }
    >
      <SignedInShell>{children}</SignedInShell>
    </Suspense>
  );
}
