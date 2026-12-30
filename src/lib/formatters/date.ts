/** Giddh sends and expects dates as DD-MM-YYYY (APP_CONFIG.apiDateFormat). */
const API_DATE_PATTERN = /^(\d{2})-(\d{2})-(\d{4})$/;

const pad = (value: number) => String(value).padStart(2, "0");

export function toApiDate(date: Date): string {
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
}

/** Parses DD-MM-YYYY (an optional time after a space is ignored). Returns null when invalid. */
export function fromApiDate(value: string): Date | null {
  const match = API_DATE_PATTERN.exec(value.trim().split(" ")[0] ?? "");
  if (!match) return null;
  const [, day, month, year] = match.map(Number) as [number, number, number, number];
  const date = new Date(year, month - 1, day);
  return date.getDate() === day && date.getMonth() === month - 1 ? date : null;
}

/** Whole days from a date to today; negative when it is still to come. */
export function daysSince(date: Date, today = new Date()): number {
  const day = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  return Math.round((day(today) - day(date)) / (24 * 60 * 60 * 1000));
}

/** Parses Giddh timestamps "DD-MM-YYYY HH:mm:ss" (session expiresAt). */
export function fromApiDateTime(value: string): Date | null {
  const [datePart, timePart = "00:00:00"] = value.trim().split(" ");
  const date = fromApiDate(datePart ?? "");
  if (!date) return null;
  const [hours = 0, minutes = 0, seconds = 0] = timePart.split(":").map(Number);
  date.setHours(hours, minutes, seconds, 0);
  return date;
}

/** Human date for screens, in the user's locale. */
export function formatDisplayDate(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Browser timezone offset as Giddh's `z` param, e.g. "UTC+05:30". */
export function toGiddhTimezone(offsetMinutes: number): string {
  const total = -offsetMinutes;
  const sign = total >= 0 ? "+" : "-";
  const abs = Math.abs(total);
  return `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** DD-MM-YYYY from an <input type="date"> value (YYYY-MM-DD). Empty when not set. */
export function fromInputDate(value: string): string {
  return value ? value.split("-").reverse().join("-") : "";
}

/** <input type="date"> value (YYYY-MM-DD) from DD-MM-YYYY. Empty when not set. */
export function apiToInputDate(value: string): string {
  return value ? value.split("-").reverse().join("-") : "";
}

/** <input type="date"> value (YYYY-MM-DD) for a date. */
export function toInputDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
