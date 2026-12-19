import { describe, expect, it } from "vitest";

import { formatMessage } from "./index";

describe("formatMessage", () => {
  it("fills placeholders", () => {
    expect(formatMessage("{brandName} Petty Cash", { brandName: "Giddh" })).toBe(
      "Giddh Petty Cash",
    );
  });

  it("drops unknown placeholders instead of showing braces", () => {
    expect(formatMessage("{brandName} Petty Cash")).toBe("Petty Cash");
  });
});
