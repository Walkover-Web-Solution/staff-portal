import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getOtpWidgetConfig } from "@/config/otp-widget";
import { OtpLoginButton } from "@/features/auth/components/otp-login-button";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.auth.loginTitle };

/** Reads the widget settings at request time, inside Suspense (Cache Components rule, D11). */
async function OtpLogin() {
  const widget = await getOtpWidgetConfig();
  if (!widget) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {messages.auth.loginNotConfigured}
      </p>
    );
  }
  return <OtpLoginButton widgetId={widget.widgetId} tokenAuth={widget.tokenAuth} />;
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
