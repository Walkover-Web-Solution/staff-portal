import { beforeEach, describe, expect, it } from "vitest";

import { LOGIN_REASON } from "@/constants/routes";
import { REGION } from "@/constants/regions";

import type { Session } from "./session-schema";
import {
  clearSession,
  isExpired,
  needsRenewal,
  readSession,
  takeEndReason,
  writeSession,
} from "./session-store";

const session: Session = {
  sessionId: "sid",
  expiresAt: "2030-01-02T00:00:00.000Z",
  region: REGION.india,
  user: { uniqueName: "u@example.com", name: "U", email: "u@example.com" },
};

beforeEach(() => window.localStorage.clear());

describe("session store", () => {
  it("round-trips a valid session and ignores a malformed one", () => {
    writeSession(session);
    expect(readSession()).toEqual(session);
    window.localStorage.setItem("pc_session", "{not json");
    expect(readSession()).toBeNull();
  });

  it("clears the session and remembers why once", () => {
    writeSession(session);
    clearSession(LOGIN_REASON.expired);
    expect(readSession()).toBeNull();
    expect(takeEndReason()).toBe(LOGIN_REASON.expired);
    expect(takeEndReason()).toBeUndefined();
  });

  it("knows when a session has expired or is due for renewal", () => {
    const expiry = new Date(session.expiresAt).getTime();
    expect(isExpired(session, expiry)).toBe(true);
    expect(isExpired(session, expiry - 1)).toBe(false);
    expect(needsRenewal(session, 24, expiry - 60 * 60 * 1000)).toBe(true);
    expect(needsRenewal(session, 24, expiry - 48 * 60 * 60 * 1000)).toBe(false);
  });
});
