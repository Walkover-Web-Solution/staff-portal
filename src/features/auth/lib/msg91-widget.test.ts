import { describe, expect, it } from "vitest";

import { accessTokenFrom } from "./msg91-widget";

describe("accessTokenFrom", () => {
  it("reads the token from data.message", () => {
    expect(accessTokenFrom({ type: "success", message: "jwt-token" })).toBe("jwt-token");
  });

  it("rejects a missing or empty token", () => {
    expect(accessTokenFrom({ type: "success" })).toBeNull();
    expect(accessTokenFrom({ message: "  " })).toBeNull();
    expect(accessTokenFrom({ message: 42 })).toBeNull();
  });
});
