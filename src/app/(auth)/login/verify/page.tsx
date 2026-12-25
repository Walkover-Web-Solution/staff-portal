import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { ROUTES } from "@/constants/routes";
import { VerifyOtpForm } from "@/features/auth/components/verify-otp-form";
import { maskContact, readPendingTwoFactor } from "@/lib/auth/pending-two-factor";
import { formatMessage, messages } from "@/messages";

export const metadata: Metadata = { title: messages.auth.verifyTitle };

/** Reads the pending 2FA cookie inside Suspense (Cache Components rule). */
async function VerifyContent() {
  const pending = await readPendingTwoFactor();
  if (!pending) redirect(ROUTES.login);
  return (
    <>
      <PageHeader
        title={messages.auth.verifyTitle}
        hint={formatMessage(messages.auth.verifyHint, { contact: maskContact(pending) })}
      />
      <VerifyOtpForm />
    </>
  );
}

/** Two-factor step after OTP sign-in (A4). */
export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <VerifyContent />
    </Suspense>
  );
}
