import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_HEADER } from "@/constants/http";
import { API_ROUTES } from "@/constants/routes";
import { AppError } from "@/lib/api/errors";
import type * as GoogleProfile from "@/lib/auth/google-profile";
import { APP_ERROR_CODE } from "@/types/api";

const { giddhRequest, fetchGoogleAccount, writeSession, writePendingTwoFactor } = vi.hoisted(
  () => ({
    giddhRequest: vi.fn(),
    fetchGoogleAccount: vi.fn(),
    writeSession: vi.fn(),
    writePendingTwoFactor: vi.fn(),
  }),
);
vi.mock("server-only", () => ({}));
vi.mock("@/lib/api/giddh-client", () => ({ giddhRequest }));
vi.mock("@/lib/auth/session", () => ({
  writeSession,
  clearSession: vi.fn(),
  readSession: vi.fn(),
  isExpired: vi.fn(),
}));
vi.mock("@/lib/auth/renew-session", () => ({ renewIfNeeded: vi.fn() }));
vi.mock("@/lib/auth/pending-two-factor", () => ({
  writePendingTwoFactor,
  clearPendingTwoFactor: vi.fn(),
}));
vi.mock("@/lib/auth/google-profile", async (original) => ({
  ...(await original<typeof GoogleProfile>()),
  fetchGoogleAccount,
}));
const { POST } = await import("./route");

const sessionBody = {
  user: { uniqueName: "asha", name: "Asha Rao", email: "asha@example.com" },
  session: { id: "session-1", expiresAt: "21-12-2099 05:21:11" },
};
const send = (body: unknown) =>
  POST(
    new NextRequest(`http://localhost${API_ROUTES.googleLogin}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  for (const mock of [giddhRequest, fetchGoogleAccount, writeSession, writePendingTwoFactor]) {
    mock.mockReset();
  }
  fetchGoogleAccount.mockResolvedValue(null);
});

describe("POST /api/auth/google-login", () => {
  it("refuses a request without a token and does not call Giddh", async () => {
    const response = await send({});
    expect(response.status).toBe(400);
    expect(giddhRequest).not.toHaveBeenCalled();
  });

  it("sends the token to Giddh in the Access-Token header and seals the session", async () => {
    giddhRequest.mockResolvedValue(sessionBody);
    fetchGoogleAccount.mockResolvedValue({
      name: "Asha R",
      email: "asha@example.com",
      photoUrl: "https://photos.example/a.jpg",
    });
    const response = await send({ accessToken: "google-token" });
    expect(giddhRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        path: GIDDH_API.googleLogin(),
        method: "GET",
        headers: { [HTTP_HEADER.giddhAccessToken]: "google-token" },
      }),
    );
    expect(giddhRequest.mock.calls[0]![0]).not.toHaveProperty("body");
    expect(writeSession).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "session-1", user: sessionBody.user }),
    );
    const answer = await response.json();
    expect(answer).toEqual({
      next: "home",
      account: {
        name: "Asha R",
        email: "asha@example.com",
        photoUrl: "https://photos.example/a.jpg",
      },
    });
    // Neither token goes back to the browser.
    expect(JSON.stringify(answer)).not.toContain("google-token");
    expect(JSON.stringify(answer)).not.toContain("session-1");
  });

  it("remembers the person Giddh signed in when Google gives no profile", async () => {
    giddhRequest.mockResolvedValue(sessionBody);
    const answer = await (await send({ accessToken: "t" })).json();
    expect(answer.account).toEqual({ name: "Asha Rao", email: "asha@example.com" });
  });

  it("starts the code step when Giddh asks to verify the mobile first", async () => {
    giddhRequest.mockResolvedValue({
      statusCode: "AUTHENTICATE_TWO_WAY",
      contactNumber: "9876543210",
      countryCode: 91,
    });
    const answer = await (await send({ accessToken: "t" })).json();
    expect(answer).toEqual({ next: "verify", account: null });
    expect(writePendingTwoFactor).toHaveBeenCalledWith(
      expect.objectContaining({ mobileNumber: "9876543210", countryCode: "91" }),
    );
    expect(writeSession).not.toHaveBeenCalled();
  });

  it("passes on Giddh's refusal and makes no session", async () => {
    giddhRequest.mockRejectedValue(new AppError(APP_ERROR_CODE.unauthorized, "Invalid token", 401));
    const response = await send({ accessToken: "t" });
    expect(response.status).toBe(401);
    expect(writeSession).not.toHaveBeenCalled();
  });
});
