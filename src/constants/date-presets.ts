/** Date shortcuts on the claims list, same set as the mobile app. */
export const DATE_PRESET = {
  thisMonth: "thisMonth",
  lastMonth: "lastMonth",
  thisQuarter: "thisQuarter",
  lastQuarter: "lastQuarter",
  financialYear: "financialYear",
  custom: "custom",
} as const;
export type DatePreset = (typeof DATE_PRESET)[keyof typeof DATE_PRESET];

/** Mobile parity: the list opens on this month to today. */
export const DEFAULT_DATE_PRESET: DatePreset = DATE_PRESET.thisMonth;
