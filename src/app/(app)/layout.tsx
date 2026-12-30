import { Suspense } from "react";

import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { InstallButton } from "@/components/shared/install-button";
import { getBrandConfig } from "@/config/brand";
import { TEST_IDS } from "@/constants/test-ids";
import { AppMenu } from "@/features/companies/components/app-menu";
import { SideMenu, SideMenuButton } from "@/features/navigation/components/side-menu";
import { formatMessage, messages } from "@/messages";

/**
 * Signed-in shell. It holds no private data, so it is the same for everyone and
 * the service worker can keep it for offline use. Who may see what is decided
 * where the data is: proxy.ts turns away visitors with no session cookie, every
 * /api route checks the session, and the screens wait for it in the browser (D15).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  const { brandName, calendlyUrl, salesEmail, supportEmail } = getBrandConfig();
  const appName = formatMessage(messages.app.name, { brandName });
  return (
    <>
      <header
        data-testid={TEST_IDS.appHeader}
        // Focus rings take the header's own text colour, so they show on the brand bar.
        className="sticky top-0 z-30 bg-brand-header pt-[env(safe-area-inset-top)] text-brand-header-foreground [--ring:var(--brand-header-foreground)]"
      >
        <div className="flex h-15 items-center justify-between gap-2 px-2 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {/* The menu marks the open page, which is known only in the browser for some pages. */}
            <Suspense fallback={null}>
              <SideMenuButton />
            </Suspense>
            <BrandWordmark />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <InstallButton appName={appName} />
            <AppMenu brand={{ calendlyUrl, salesEmail, supportEmail }} />
          </div>
        </div>
      </header>
      <div className="flex-1 bg-page lg:grid lg:grid-cols-[18.5rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-sidebar-border bg-sidebar lg:block">
          <div className="sticky top-15">
            <Suspense fallback={null}>
              <SideMenu />
            </Suspense>
          </div>
        </aside>
        <main id="main" className="min-w-0">
          <div className="w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </>
  );
}
