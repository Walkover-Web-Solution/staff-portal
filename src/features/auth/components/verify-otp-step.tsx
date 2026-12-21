"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { ROUTES } from "@/constants/routes";
import { maskContact } from "@/lib/auth/pending-two-factor";
import { usePendingTwoFactor } from "@/lib/auth/use-stored-auth";
import { formatMessage, messages } from "@/messages";

import { VerifyOtpForm } from "./verify-otp-form";

/** Two-factor step after OTP sign-in (A4). Without a sign-in in progress it goes back to sign-in. */
export function VerifyOtpStep() {
  const router = useRouter();
  const { ready, value: pending } = usePendingTwoFactor();

  useEffect(() => {
    if (ready && !pending) router.replace(ROUTES.login);
  }, [ready, pending, router]);

  if (!pending) return <LoadingState />;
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
