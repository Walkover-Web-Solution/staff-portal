"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { OfflineBanner } from "@/components/shared/offline-banner";
import { Toaster } from "@/components/ui/sonner";
import { createQueryClient } from "@/lib/api/query-client";

import { PwaProvider } from "./pwa-provider";
import { SessionEndedListener } from "./session-ended-listener";

type AppProvidersProps = {
  children: ReactNode;
  /** Passed from the server (config/env.ts), so the client never reads env. */
  pwaDisabled: boolean;
};

export function AppProviders({ children, pwaDisabled }: AppProvidersProps) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <PwaProvider disabled={pwaDisabled}>
        <OfflineBanner />
        {children}
        <SessionEndedListener />
        <Toaster position="top-center" richColors closeButton />
      </PwaProvider>
    </QueryClientProvider>
  );
}
