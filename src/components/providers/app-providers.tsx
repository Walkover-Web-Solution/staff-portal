"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { OfflineBanner } from "@/components/shared/offline-banner";
import { Toaster } from "@/components/ui/sonner";
import { ThemeSync } from "@/features/preferences/components/theme-sync";
import { useTheme } from "@/features/preferences/theme";
import { createQueryClient } from "@/lib/api/query-client";

import { FocusLoop } from "./focus-loop";
import { OfflineProvider } from "./offline-provider";
import { PwaProvider } from "./pwa-provider";
import { SessionEndedListener } from "./session-ended-listener";

type AppProvidersProps = {
  children: ReactNode;
  /** Passed from the server (config/env.ts), so the client never reads env. */
  pwaDisabled: boolean;
  /** Brand colour of the browser bar in the light theme. */
  themeColor: string;
};

export function AppProviders({ children, pwaDisabled, themeColor }: AppProvidersProps) {
  const [queryClient] = useState(createQueryClient);
  const { isDark } = useTheme();
  return (
    <QueryClientProvider client={queryClient}>
      <PwaProvider disabled={pwaDisabled}>
        <ThemeSync lightColor={themeColor} />
        <OfflineBanner />
        {children}
        <OfflineProvider />
        <SessionEndedListener />
        <FocusLoop />
        <Toaster position="top-center" richColors closeButton theme={isDark ? "dark" : "light"} />
      </PwaProvider>
    </QueryClientProvider>
  );
}
