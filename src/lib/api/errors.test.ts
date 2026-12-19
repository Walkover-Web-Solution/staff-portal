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
