"use client";

import { useSerwist } from "@serwist/turbopack/react";
import { useEffect } from "react";
import { toast } from "sonner";

import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

/** When a new version is waiting, offer to switch. Nothing reloads without the user's say-so. */
export function UpdatePrompt() {
  const { serwist } = useSerwist();

  useEffect(() => {
    if (!serwist) return;
    const onWaiting = () => {
      toast(messages.pwa.updateAvailable, {
        id: TEST_IDS.updateBanner,
        duration: Infinity,
        action: {
          label: messages.pwa.updateReload,
          onClick: () => {
            serwist.addEventListener("controlling", () => window.location.reload());
            serwist.messageSkipWaiting();
          },
        },
      });
    };
    serwist.addEventListener("waiting", onWaiting);
    return () => serwist.removeEventListener("waiting", onWaiting);
  }, [serwist]);

  return null;
}
