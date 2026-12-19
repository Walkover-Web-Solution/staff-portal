"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import type { ReactNode } from "react";

import { SERVICE_WORKER_SCOPE, SERVICE_WORKER_URL } from "@/lib/pwa/config";

import { UpdatePrompt } from "./update-prompt";

/**
 * Registers the service worker. Disabled in development so stale caches never
 * hide code changes. reloadOnOnline is off: a reload could lose a half-filled form.
 */
export function PwaProvider({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  return (
    <SerwistProvider
      swUrl={SERVICE_WORKER_URL}
      disable={disabled}
      reloadOnOnline={false}
      cacheOnNavigation={false}
      options={{ scope: SERVICE_WORKER_SCOPE }}
    >
      {children}
      <UpdatePrompt />
    </SerwistProvider>
  );
}
