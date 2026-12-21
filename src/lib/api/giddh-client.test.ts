import { afterEach, describe, expect, it, vi } from "vitest";

import { REGION } from "@/constants/regions";
import type { Session } from "@/lib/auth/session-schema";

import { AppError } from "./errors";
import { buildGiddhUrl, createGiddhClient, SESSION_ENDED_EVENT } from "./giddh-client";

const hosts = { apiUrl: "https://apitest.giddh.com", apiUrlUk: "https://gbapi.example" };
const session: Session = {
  sessionId: "sid",
  expiresAt: "2099-01-01T00:00:00.000Z",
  region: REGION.india,
  user: { uniqueName: "u@example.com", name: "U", email: "u@example.com" },
  company: { uniqueName: "co", name: "Co", branchCount: 2 },
  branch: { uniqueName: "br", name: "Br" },
};

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

afterEach(() => vi.restoreAllMocks());

describe("buildGiddhUrl", () => {
  it("adds lang, z and the branch for company calls", () => {
    const url = buildGiddhUrl(hosts, { path: "/company/co/branch", session }, -330);
    expect(url.origin).toBe(hosts.apiUrl);
    expect(url.searchParams.get("lang")).toBe("en");
    expect(url.searchParams.get("z")).toBe("UTC+05:30");
    expect(url.searchParams.get("branchUniqueName")).toBe("br");
  });

  it("uses the UK host for UK sessions", () => {
    const url = buildGiddhUrl(hosts, { path: "/x", region: REGION.unitedKingdom });
    expect(url.origin).toBe(hosts.apiUrlUk);
  });
});

describe("createGiddhClient", () => {
  it("calls Giddh directly with the Session-Id header and returns body", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(json(200, { status: "success", body: { ok: true } }));
    const body = await createGiddhClient(hosts).request({ path: "/v2/auth-login", session });
    expect(body).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/^https:\/\/apitest\.giddh\.com\/v2\/auth-login\?/);
    expect((init?.headers as Record<string, string>)["Session-Id"]).toBe("sid");
    expect(init?.credentials).toBe("omit");
  });

  it("shows Giddh's message when sign-in is refused, without ending a session", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      json(401, { status: "error", message: "Invalid access token provided." }),
    );
    const ended = vi.fn();
    window.addEventListener(SESSION_ENDED_EVENT, ended);
    const call = createGiddhClient(hosts).request({ path: "/v2/auth-login", method: "POST" });
    await expect(call).rejects.toThrow("Invalid access token provided.");
    expect(ended).not.toHaveBeenCalled();
    window.removeEventListener(SESSION_ENDED_EVENT, ended);
  });

  it("announces an ended session on a signed-in 401", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json(401, { status: "error" }));
    const ended = vi.fn();
    window.addEventListener(SESSION_ENDED_EVENT, ended);
    await expect(createGiddhClient(hosts).request({ path: "/x", session })).rejects.toBeInstanceOf(
      AppError,
    );
    expect(ended).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_ENDED_EVENT, ended);
  });
});
