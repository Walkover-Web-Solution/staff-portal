"use client";

import { Button } from "@/components/ui/button";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

type ErrorStateProps = {
  message?: string;
  onRetry?: () => void;
};

export function ErrorState({ message = messages.common.genericError, onRetry }: ErrorStateProps) {
  return (
    <section
      role="alert"
      data-testid={TEST_IDS.errorState}
      className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 px-6 py-10 text-center"
    >
      <p className="text-sm">{message}</p>
      {onRetry ? (
        <Button
          data-testid={TEST_IDS.errorRetry}
          variant="outline"
          className="min-h-touch"
          onClick={onRetry}
        >
          {messages.common.retry}
        </Button>
      ) : null}
    </section>
  );
}
