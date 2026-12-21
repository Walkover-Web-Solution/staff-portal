import { describe, expect, it } from "vitest";

import { messages } from "@/messages";

import { fromGiddhResponse } from "./errors";

describe("fromGiddhResponse", () => {
  it("treats 401 and SESSION_EXPIRED_OR_INVALID as unauthorized", () => {
    expect(fromGiddhResponse(401, null).code).toBe("unauthorized");
    expect(fromGiddhResponse(400, { code: "SESSION_EXPIRED_OR_INVALID" }).code).toBe(
      "unauthorized",
    );
  });

  it("shows Giddh's message for a 401 on a sign-in call (no session)", () => {
    const error = fromGiddhResponse(
      401,
      { code: "INVALID_REQUEST", message: "Invalid access token provided." },
      false,
    );
    expect(error.code).toBe("validation");
    expect(error.message).toBe("Invalid access token provided.");
    expect(error.status).toBe(401);
  });

  it("hides server error details", () => {
    const error = fromGiddhResponse(502, { message: "stack trace" });
    expect(error.code).toBe("server");
    expect(error.message).toBe(messages.errors.server);
  });

  it("shows Giddh's message for client errors", () => {
    expect(fromGiddhResponse(400, { message: "Attach file in request" }).message).toBe(
      "Attach file in request",
    );
  });
});
