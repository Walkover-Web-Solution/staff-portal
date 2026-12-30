"use client";

import { useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { DATE_PRESET, type DatePreset } from "@/constants/date-presets";
import { TEST_IDS } from "@/constants/test-ids";
import { apiToInputDate, fromInputDate } from "@/lib/formatters/date";
import type { DateRange } from "@/lib/formatters/date-range";
import { messages } from "@/messages";

type PeriodFilterProps = {
  preset: DatePreset;
  /** Custom dates, DD-MM-YYYY. */
  custom: DateRange;
  onPresetChange: (preset: DatePreset) => void;
  onCustomChange: (range: Partial<DateRange>) => void;
};

/** Date shortcuts, or two date fields for a custom period. */
export function PeriodFilter({
  preset,
  custom,
  onPresetChange,
  onCustomChange,
}: PeriodFilterProps) {
  const id = useId();
  const dateField = (end: keyof DateRange, testId: string) => (
    <div className="flex items-center gap-2">
      <Label htmlFor={`${id}-${end}`}>{messages.claims[end]}</Label>
      <Input
        id={`${id}-${end}`}
        data-testid={testId}
        type="date"
        className="min-h-touch"
        value={apiToInputDate(custom[end])}
        onChange={(event) => onCustomChange({ [end]: fromInputDate(event.target.value) })}
      />
    </div>
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <Label htmlFor={`${id}-preset`}>{messages.claims.period}</Label>
        <NativeSelect
          id={`${id}-preset`}
          data-testid={TEST_IDS.claimsPeriod}
          value={preset}
          onChange={(event) => onPresetChange(event.target.value as DatePreset)}
        >
          {Object.values(DATE_PRESET).map((value) => (
            <option key={value} value={value}>
              {messages.claims.presets[value]}
            </option>
          ))}
        </NativeSelect>
      </div>
      {preset === DATE_PRESET.custom ? (
        <div className="flex flex-wrap gap-3">
          {dateField("from", TEST_IDS.claimsFrom)}
          {dateField("to", TEST_IDS.claimsTo)}
        </div>
      ) : null}
    </div>
  );
}
