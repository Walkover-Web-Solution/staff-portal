import { describe, expect, it } from "vitest";

import { REGION } from "@/constants/regions";

import { maskContact, parsePendingTwoFactor } from "./pending-two-factor";

describe("maskContact", () => {
  it("shows the country code and last four digits", () => {
    expect(maskContact({ countryCode: "91", mobileNumber: "9876543210" })).toBe("+91 ••••••3210");
  });
});

describe("parsePendingTwoFactor", () => {
  const stored = { mobileNumber: "9876543210", countryCode: "91", region: REGION.india };

  it("reads a step that has not expired", () => {
    const raw = JSON.stringify({ ...stored, expiresAt: 2_000 });
    expect(parsePendingTwoFactor(raw, 1_000)).toEqual(stored);
  });

  it("drops an expired, missing or malformed step", () => {
    expect(
      parsePendingTwoFactor(JSON.stringify({ ...stored, expiresAt: 1_000 }), 1_000),
    ).toBeNull();
    expect(parsePendingTwoFactor(null)).toBeNull();
    expect(parsePendingTwoFactor("{not json")).toBeNull();
  });
});
