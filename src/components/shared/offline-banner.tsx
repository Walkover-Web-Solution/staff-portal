"use client";

import { TEST_IDS } from "@/constants/test-ids";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { messages } from "@/messages";

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div
      role="status"
      data-testid={TEST_IDS.offlineBanner}
      className="bg-status-pending-bg px-4 py-2 text-center text-sm text-status-pending"
    >
      {messages.offline.banner}
    </div>
  );
}
