import { describe, expect, it } from "vitest";

import { fromInputDate } from "./date";
import { financialYearRange, isValidRange, presetRange } from "./date-range";

const today = new Date(2026, 11, 23, 18, 30);

describe("presetRange", () => {
  it("covers months and quarters up to today", () => {
    expect(presetRange("thisMonth", today)).toEqual({ from: "01-12-2026", to: "23-12-2026" });
    expect(presetRange("lastMonth", today)).toEqual({ from: "01-11-2026", to: "30-11-2026" });
    expect(presetRange("thisQuarter", today)).toEqual({ from: "01-10-2026", to: "23-12-2026" });
    expect(presetRange("lastQuarter", today)).toEqual({ from: "01-07-2026", to: "30-09-2026" });
  });

  it("crosses the year boundary", () => {
    const january = new Date(2027, 0, 5);
    expect(presetRange("lastMonth", january)).toEqual({ from: "01-12-2026", to: "31-12-2026" });
    expect(presetRange("lastQuarter", january)).toEqual({ from: "01-10-2026", to: "31-12-2026" });
  });
});

describe("financialYearRange", () => {
  it("starts at the financial year that contains today, including its last day", () => {
    const years = [
      { starts: "01-04-2025", ends: "31-03-2026" },
      { starts: "01-04-2026", ends: "31-03-2027" },
    ];
    expect(financialYearRange(years, today)).toEqual({ from: "01-04-2026", to: "23-12-2026" });
    expect(financialYearRange(years, new Date(2026, 2, 31, 23, 0))?.from).toBe("01-04-2025");
    expect(financialYearRange(years.slice(0, 1), today)).toBeNull();
  });
});

describe("isValidRange", () => {
  it("needs two real dates in order", () => {
    expect(isValidRange({ from: "01-12-2026", to: "01-12-2026" })).toBe(true);
    expect(isValidRange({ from: "02-12-2026", to: "01-12-2026" })).toBe(false);
    expect(isValidRange({ from: "", to: "01-12-2026" })).toBe(false);
  });

  it("accepts dates from a date field", () => {
    expect(fromInputDate("2026-12-09")).toBe("09-12-2026");
    expect(fromInputDate("")).toBe("");
  });
});
