"use client";

import { useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DATE_PRESET, type DatePreset } from "@/constants/date-presets";
import { TEST_IDS } from "@/constants/test-ids";
import { fromInputDate } from "@/lib/formatters/date";
import type { DateRange } from "@/lib/formatters/date-range";
import { messages } from "@/messages";

type PeriodFilterProps = {
  preset: DatePreset;
  onPresetChange: (preset: DatePreset) => void;
  onCustomChange: (update: (range: DateRange) => DateRange) => void;
};

/** Date shortcuts, or two date fields for a custom period. */
export function PeriodFilter({ preset, onPresetChange, onCustomChange }: PeriodFilterProps) {
  const id = useId();
  const dateField = (end: keyof DateRange, testId: string) => (
    <div className="flex-1">
      <Label htmlFor={`${id}-${end}`}>{messages.claims[end]}</Label>
      <Input
        id={`${id}-${end}`}
        data-testid={testId}
        type="date"
        className="mt-1 min-h-touch"
        onChange={(event) => {
          const value = fromInputDate(event.target.value);
          onCustomChange((range) => ({ ...range, [end]: value }));
        }}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div>
        <Label htmlFor={`${id}-preset`}>{messages.claims.period}</Label>
        <select
          id={`${id}-preset`}
          data-testid={TEST_IDS.claimsPeriod}
          value={preset}
          onChange={(event) => onPresetChange(event.target.value as DatePreset)}
          className="mt-1 min-h-touch w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:outline-2 focus-visible:outline-ring md:text-sm"
        >
          {Object.values(DATE_PRESET).map((value) => (
            <option key={value} value={value}>
              {messages.claims.presets[value]}
            </option>
          ))}
        </select>
      </div>
      {preset === DATE_PRESET.custom ? (
        <div className="flex gap-3">
          {dateField("from", TEST_IDS.claimsFrom)}
          {dateField("to", TEST_IDS.claimsTo)}
        </div>
      ) : null}
    </div>
  );
}
