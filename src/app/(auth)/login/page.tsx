import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { getBrandConfig } from "@/config/brand";
import { OtpLoginButton } from "@/features/auth/components/otp-login-button";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.auth.loginTitle };

/** Email and mobile OTP through the MSG91 widget (A2). Google sign-in (A1) comes next. */
export default function LoginPage() {
  const { otpWidgetId, otpTokenAuth } = getBrandConfig();
  return (
    <>
      <PageHeader title={messages.auth.loginTitle} hint={messages.auth.loginHint} />
      <OtpLoginButton widgetId={otpWidgetId} tokenAuth={otpTokenAuth} />
    </>
  );
}
