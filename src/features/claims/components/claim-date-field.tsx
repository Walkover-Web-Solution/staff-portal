"use client";

import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";

import { FieldError } from "@/components/shared/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import type { ClaimForm } from "../create-schema";

/** The claim date. A new claim starts on today. */
export function ClaimDateField({ form }: { form: UseFormReturn<ClaimForm> }) {
  const id = useId();
  const error = form.formState.errors.date?.message;
  return (
    <div>
      <Label htmlFor={id}>{messages.newClaim.date}</Label>
      <Input
        id={id}
        type="date"
        data-testid={TEST_IDS.claimDate}
        className="mt-1 min-h-touch"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...form.register("date")}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
