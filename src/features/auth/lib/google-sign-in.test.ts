import { afterEach, describe, expect, it, vi } from "vitest";

import { GOOGLE_SIGN_IN, GOOGLE_SIGN_IN_FAILURE } from "@/constants/google";

import { GoogleSignInError, loadGoogleSignIn, requestGoogleToken } from "./google-sign-in";

type Config = Parameters<
  NonNullable<NonNullable<NonNullable<Window["google"]>["accounts"]>["oauth2"]>["initTokenClient"]
>[0];

/** Puts a stand-in for Google's script on the page and returns what it was asked. */
function fakeGoogle(answer: (config: Config) => void) {
  const asked: Config[] = [];
  window.google = {
    accounts: {
      oauth2: {
        initTokenClient: (config) => {
          asked.push(config);
          return { requestAccessToken: () => answer(config) };
        },
      },
    },
  };
  return asked;
}

afterEach(() => {
  delete window.google;
  document.head.querySelectorAll("script").forEach((script) => script.remove());
});

describe("requestGoogleToken", () => {
  it("asks for email and profile and resolves with the access token", async () => {
    const asked = fakeGoogle((config) => config.callback({ access_token: "token-1" }));
    await expect(requestGoogleToken("client-1")).resolves.toBe("token-1");
    expect(asked[0]).toMatchObject({ client_id: "client-1", scope: GOOGLE_SIGN_IN.scope });
    expect(asked[0]).not.toHaveProperty("login_hint");
    expect(asked[0]).not.toHaveProperty("prompt");
  });

  it("offers the last account first", async () => {
    const asked = fakeGoogle((config) => config.callback({ access_token: "t" }));
    await requestGoogleToken("client-1", { loginHint: "asha@example.com" });
    expect(asked[0]?.login_hint).toBe("asha@example.com");
  });

  it("shows the account list to use another account", async () => {
    const asked = fakeGoogle((config) => config.callback({ access_token: "t" }));
    await requestGoogleToken("client-1", { selectAccount: true });
    expect(asked[0]?.prompt).toBe(GOOGLE_SIGN_IN.promptSelectAccount);
  });

  it.each([
    ["popup_closed", GOOGLE_SIGN_IN_FAILURE.closed],
    ["popup_failed_to_open", GOOGLE_SIGN_IN_FAILURE.blocked],
    ["unknown", GOOGLE_SIGN_IN_FAILURE.refused],
  ])("says why the pop-up gave no token: %s", async (type, reason) => {
    fakeGoogle((config) => config.error_callback({ type }));
    const error = await requestGoogleToken("client-1").catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(GoogleSignInError);
    expect((error as GoogleSignInError).reason).toBe(reason);
  });

  it("rejects when Google refuses or sends no token", async () => {
    fakeGoogle((config) => config.callback({ error: "access_denied" }));
    await expect(requestGoogleToken("client-1")).rejects.toMatchObject({
      reason: GOOGLE_SIGN_IN_FAILURE.refused,
    });
    fakeGoogle((config) => config.callback({}));
    await expect(requestGoogleToken("client-1")).rejects.toMatchObject({
      reason: GOOGLE_SIGN_IN_FAILURE.refused,
    });
  });

  it("rejects when Google's script is not on the page", async () => {
    await expect(requestGoogleToken("client-1")).rejects.toMatchObject({
      reason: GOOGLE_SIGN_IN_FAILURE.notLoaded,
    });
  });
});

describe("loadGoogleSignIn", () => {
  const script = () =>
    document.head.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SIGN_IN.scriptUrl}"]`);

  it("adds Google's script once and can be tried again after a failure", async () => {
    const first = loadGoogleSignIn();
    const second = loadGoogleSignIn();
    expect(document.head.querySelectorAll("script")).toHaveLength(1);
    script()!.onerror!(new Event("error"));
    await expect(first).rejects.toThrow();
    await expect(second).rejects.toThrow();
    expect(script()).toBeNull();

    const again = loadGoogleSignIn();
    fakeGoogle(vi.fn());
    script()!.onload!(new Event("load"));
    await expect(again).resolves.toBeUndefined();
  });

  it("does nothing when the script is already there", async () => {
    fakeGoogle(vi.fn());
    await loadGoogleSignIn();
    expect(script()).toBeNull();
  });
});
