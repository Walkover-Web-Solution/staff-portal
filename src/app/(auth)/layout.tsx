import { BrandLogo } from "@/components/shared/brand-logo";
import { InstallButton } from "@/components/shared/install-button";
import { getBrandConfig } from "@/config/brand";
import { formatMessage, messages } from "@/messages";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  const appName = formatMessage(messages.app.name, { brandName: getBrandConfig().brandName });
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10"
    >
      <BrandLogo className="mb-6 size-12 rounded-xl" />
      {children}
      <div className="mt-6 flex justify-center empty:hidden">
        <InstallButton appName={appName} />
      </div>
    </main>
  );
}
