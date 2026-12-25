import { afterEach, describe, expect, it, vi } from "vitest";

import { GOOGLE_SIGN_IN } from "@/constants/google";

vi.mock("server-only", () => ({}));
const { fetchGoogleAccount, toGoogleAccount } = await import("./google-profile");

afterEach(() => vi.restoreAllMocks());

const answer = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("fetchGoogleAccount", () => {
  it("sends the token in a header, never in the address", async () => {
    const fetchMock = answer({
      email: "asha@example.com",
      name: "Asha Rao",
      picture: "https://photos.example/a.jpg",
    });
    await expect(fetchGoogleAccount("token-1")).resolves.toEqual({
      name: "Asha Rao",
      email: "asha@example.com",
      photoUrl: "https://photos.example/a.jpg",
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(GOOGLE_SIGN_IN.userInfoUrl);
    expect(String(url)).not.toContain("token-1");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer token-1");
  });

  it("gives nothing when Google refuses, answers oddly or cannot be reached", async () => {
    answer({ error: "invalid_token" }, 401);
    await expect(fetchGoogleAccount("bad")).resolves.toBeNull();
    answer({ name: "No email" });
    await expect(fetchGoogleAccount("t")).resolves.toBeNull();
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    await expect(fetchGoogleAccount("t")).resolves.toBeNull();
  });
});

describe("toGoogleAccount", () => {
  it("drops a photo that is not https and keeps the rest", () => {
    expect(
      toGoogleAccount({ name: "Asha", email: "asha@example.com", photoUrl: "javascript:alert(1)" }),
    ).toEqual({ name: "Asha", email: "asha@example.com" });
  });

  it("needs an email", () => {
    expect(toGoogleAccount({ name: "Asha", email: "" })).toBeNull();
    expect(toGoogleAccount({ name: "Asha" })).toBeNull();
  });
});
