import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { maskContact } = await import("./pending-two-factor");

describe("maskContact", () => {
  it("shows the country code and last four digits", () => {
    expect(maskContact({ countryCode: "91", mobileNumber: "9876543210" })).toBe("+91 ••••••3210");
  });
});
