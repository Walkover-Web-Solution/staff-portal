import { describe, expect, it } from "vitest";

import { fromApiDate, fromApiDateTime, toApiDate, toGiddhTimezone } from "./date";

describe("API dates", () => {
  it("round-trips DD-MM-YYYY", () => {
    const date = new Date(2026, 11, 9);
    expect(toApiDate(date)).toBe("09-12-2026");
    expect(fromApiDate("09-12-2026")?.getTime()).toBe(date.getTime());
  });

  it("rejects impossible dates", () => {
    expect(fromApiDate("31-02-2026")).toBeNull();
    expect(fromApiDate("2026-12-09")).toBeNull();
  });

  it("parses session timestamps", () => {
    expect(fromApiDateTime("21-12-2026 05:21:11")?.getTime()).toBe(
      new Date(2026, 11, 21, 5, 21, 11).getTime(),
    );
  });
});

describe("toGiddhTimezone", () => {
  it("formats India and negative offsets", () => {
    expect(toGiddhTimezone(-330)).toBe("UTC+05:30");
    expect(toGiddhTimezone(300)).toBe("UTC-05:00");
    expect(toGiddhTimezone(0)).toBe("UTC+00:00");
  });
});
