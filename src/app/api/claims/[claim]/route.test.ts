import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { APP_ERROR_CODE } from "@/types/api";

vi.mock("server-only", () => ({}));
const { giddhRequest, clearSession } = vi.hoisted(() => ({
  giddhRequest: vi.fn(),
  clearSession: vi.fn(),
}));
vi.mock("@/lib/api/giddh-client", () => ({ giddhRequest }));
vi.mock("@/lib/auth/renew-session", () => ({ renewIfNeeded: async (session: unknown) => session }));
vi.mock("@/lib/auth/session", () => ({
  clearSession,
  isExpired: () => false,
  readSession: async () => ({ company: { uniqueName: "co", name: "Co", branchCount: 1 } }),
}));
const { GET } = await import("./route");
const { appError } = await import("@/lib/api/errors");

const read = () =>
  GET(new NextRequest("http://x/api/claims/c1?company=co&branch="), {
    params: Promise.resolve({ claim: "c1" }),
  });

beforeEach(() => {
  giddhRequest.mockReset();
});

describe("GET /api/claims/[claim]", () => {
  it("answers the claim's lines", async () => {
    giddhRequest.mockResolvedValue({ description: "Taxi" });
    expect(await (await read()).json()).toMatchObject({ description: "Taxi", items: [] });
    expect(giddhRequest.mock.calls[0]?.[0].path).toBe("/company/co/pettycash-manager/ledger/c1");
  });

  it("answers null when Giddh refuses, and keeps the person signed in", async () => {
    giddhRequest.mockRejectedValue(appError(APP_ERROR_CODE.unauthorized, undefined, 401));
    const response = await read();
    expect(response.status).toBe(200);
    expect(await response.json()).toBeNull();
    expect(clearSession).not.toHaveBeenCalled();
  });
});
