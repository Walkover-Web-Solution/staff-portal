import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/shared/loading-state";
import { getClientConfig } from "@/config/client-config";
import { VerifyOtpStep } from "@/features/auth/components/verify-otp-step";
import { GiddhClientProvider } from "@/lib/api";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.auth.verifyTitle };

/** Reads the Giddh host at request time, inside Suspense (Cache Components rule, D12). */
async function VerifyContent() {
  const { giddh } = await getClientConfig();
  return (
    <GiddhClientProvider apiUrl={giddh.apiUrl} apiUrlUk={giddh.apiUrlUk}>
      <VerifyOtpStep />
    </GiddhClientProvider>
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
