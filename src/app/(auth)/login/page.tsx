import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getClientConfig } from "@/config/client-config";
import { OtpLoginButton } from "@/features/auth/components/otp-login-button";
import { GiddhClientProvider } from "@/lib/api";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.auth.loginTitle };

/** Reads the widget and Giddh host at request time, inside Suspense (Cache Components rule, D11, D12). */
async function OtpLogin() {
  const { giddh, otpWidget: widget } = await getClientConfig();
  if (!widget) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {messages.auth.loginNotConfigured}
      </p>
    );
  }
  return (
    <GiddhClientProvider apiUrl={giddh.apiUrl} apiUrlUk={giddh.apiUrlUk}>
      <OtpLoginButton widgetId={widget.widgetId} tokenAuth={widget.tokenAuth} />
    </GiddhClientProvider>
  );
}

/** Email and mobile OTP through the MSG91 widget (A2). Google sign-in (A1) comes next. */
export default function LoginPage() {
  return (
    <>
      <PageHeader title={messages.auth.loginTitle} hint={messages.auth.loginHint} />
      <Suspense
        fallback={
          <Button className="min-h-touch w-full" disabled>
            {messages.auth.loginWidgetLoading}
          </Button>
        }
      >
        <OtpLogin />
      </Suspense>
    </>
  );
}
