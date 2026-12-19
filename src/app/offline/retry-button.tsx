"use client";

import { Button } from "@/components/ui/button";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

export function RetryButton() {
  return (
    <Button
      data-testid={TEST_IDS.offlineRetry}
      className="min-h-touch"
      onClick={() => window.location.reload()}
    >
      {messages.common.retry}
    </Button>
  );
}
