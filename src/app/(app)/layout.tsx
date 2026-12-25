import { BrandLogo } from "@/components/shared/brand-logo";
import { InstallButton } from "@/components/shared/install-button";
import { getBrandConfig } from "@/config/brand";
import { TEST_IDS } from "@/constants/test-ids";
import { AppMenu } from "@/features/companies/components/app-menu";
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
        className="sticky top-0 z-30 border-b bg-background pt-[env(safe-area-inset-top)]"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-2">
          <span className="flex min-w-0 items-center gap-2">
            <BrandLogo />
            <span className="min-w-0 truncate font-semibold">{appName}</span>
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <InstallButton appName={appName} />
            <AppMenu brand={{ calendlyUrl, salesEmail, supportEmail }} />
          </div>
        </div>
      </header>
      {/* Room at the bottom for the action bar phones show there (PageHeader). */}
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-28 sm:py-6">
        {children}
      </main>
    </>
  );
}
