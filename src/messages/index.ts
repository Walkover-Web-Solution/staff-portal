import { en } from "./en";

/** Swap by locale later; every screen imports text from here. */
export const messages = en;

export type MessageValues = Record<string, string | number>;

/** Fills {placeholders}. Unknown placeholders are left empty so a missing brand value never shows braces. */
export function formatMessage(template: string, values: MessageValues = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? "")).trim();
}

export type { Messages } from "./en";
