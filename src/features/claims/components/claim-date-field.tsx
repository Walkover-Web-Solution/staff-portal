"use client";

import { useId, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";

import { FieldError } from "@/components/shared/field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TEST_IDS } from "@/constants/test-ids";
import { toInputDate } from "@/lib/formatters/date";
import { messages } from "@/messages";

import type { ClaimForm } from "../create-schema";

/** The claim date, with the mobile app's Today and Yesterday shortcuts. */
export function ClaimDateField({ form }: { form: UseFormReturn<ClaimForm> }) {
  const id = useId();
  const value = useWatch({ control: form.control, name: "date" });
  const [shortcuts] = useState(() => {
    const now = new Date();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return [
      { label: messages.newClaim.today, date: toInputDate(now), testId: TEST_IDS.claimDateToday },
      {
        label: messages.newClaim.yesterday,
        date: toInputDate(yesterday),
        testId: TEST_IDS.claimDateYesterday,
      },
    ];
  });
  const error = form.formState.errors.date?.message;

  return (
    <div>
      <Label htmlFor={id}>{messages.newClaim.date}</Label>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id={id}
          type="date"
          data-testid={TEST_IDS.claimDate}
          className="min-h-touch min-w-40 flex-1"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...form.register("date")}
        />
        {shortcuts.map(({ label, date, testId }) => (
          <Button
            key={testId}
            type="button"
            data-testid={testId}
            variant={value === date ? "default" : "outline"}
            aria-pressed={value === date}
            className="min-h-touch"
            onClick={() => form.setValue("date", date, { shouldDirty: true, shouldValidate: true })}
          >
            {label}
          </Button>
        ))}
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
