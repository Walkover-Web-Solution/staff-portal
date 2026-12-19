import { describe, expect, it } from "vitest";

import { parseLoginBody, sessionFromLogin } from "./login-response";

const sessionBody = {
  user: { uniqueName: "user1", name: "Test User", email: "test@example.com" },
  session: { id: "session-1", expiresAt: "21-12-2026 05:21:11" },
  loggedInRegion: "IND",
};

describe("parseLoginBody", () => {
  it("reads a session body", () => {
    const result = parseLoginBody(sessionBody);
    expect(result.kind).toBe("session");
    if (result.kind !== "session") return;
    const session = sessionFromLogin(result.body);
    expect(session.sessionId).toBe("session-1");
    expect(session.region).toBe("IN");
    expect(session.user.uniqueName).toBe("user1");
  });

  it("reads a two-factor challenge, with a numeric country code", () => {
    const result = parseLoginBody({
      statusCode: "AUTHENTICATE_TWO_WAY",
      contactNumber: "9876543210",
      countryCode: 91,
    });
    expect(result).toEqual({
      kind: "twoFactor",
      body: { statusCode: "AUTHENTICATE_TWO_WAY", contactNumber: "9876543210", countryCode: "91" },
    });
  });

  it("throws on a body that is neither", () => {
    expect(() => parseLoginBody({ foo: "bar" })).toThrow();
  });
});
