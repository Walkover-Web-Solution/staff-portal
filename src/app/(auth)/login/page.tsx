import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getGoogleClientId } from "@/config/google";
import { getOtpWidgetConfig } from "@/config/otp-widget";
import { GoogleLoginButton } from "@/features/auth/components/google-login-button";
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

/** Shown only when a Google client id is set; the page then offers both ways to sign in. */
async function GoogleLogin() {
  const clientId = await getGoogleClientId();
  if (!clientId) return null;
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-sm text-muted-foreground">
        <span aria-hidden className="h-px flex-1 bg-border" />
        {messages.auth.loginOr}
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>
      <GoogleLoginButton clientId={clientId} />
    </>
  );
}

/** Email and mobile OTP through the MSG91 widget (A2), and Google sign-in (A1). */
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
      <Suspense fallback={null}>
        <GoogleLogin />
      </Suspense>
    </>
  );
}
