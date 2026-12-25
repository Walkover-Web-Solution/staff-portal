import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GOOGLE_SIGN_IN_FAILURE } from "@/constants/google";
import { ROUTES } from "@/constants/routes";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { TEST_IDS } from "@/constants/test-ids";
import { googleAccountSchema } from "@/lib/auth/google-account-schema";
import { clearUserStorage, readStored, writeStored } from "@/lib/storage/local-store";
import { messages } from "@/messages";

import type * as GoogleSignIn from "../lib/google-sign-in";
import { GoogleSignInError } from "../lib/google-sign-in";
import { GoogleLoginButton } from "./google-login-button";

const { replace, googleLogin, requestGoogleToken, toastError } = vi.hoisted(() => ({
  replace: vi.fn(),
  googleLogin: vi.fn(),
  requestGoogleToken: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: toastError } }));
vi.mock("../api", () => ({ authApi: { googleLogin } }));
vi.mock("../lib/google-sign-in", async (original) => ({
  ...(await original<typeof GoogleSignIn>()),
  loadGoogleSignIn: () => Promise.resolve(),
  requestGoogleToken,
}));

const text = messages.auth;
const asha = { name: "Asha Rao", email: "asha@example.com" };
const remembered = () => readStored(STORAGE_KEYS.lastGoogleAccount, googleAccountSchema);

afterEach(cleanup);
beforeEach(() => {
  window.localStorage.clear();
  for (const mock of [replace, googleLogin, requestGoogleToken, toastError]) mock.mockReset();
  requestGoogleToken.mockResolvedValue("google-token");
  googleLogin.mockResolvedValue({ next: "home", account: asha });
});

describe("GoogleLoginButton", () => {
  it("signs in with Google and remembers the account, never the token", async () => {
    const user = userEvent.setup();
    render(<GoogleLoginButton clientId="client-1" />);
    await user.click(screen.getByTestId(TEST_IDS.googleLoginButton));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(ROUTES.pettyCash));
    expect(requestGoogleToken).toHaveBeenCalledWith("client-1", { selectAccount: false });
    expect(googleLogin).toHaveBeenCalledWith("google-token");
    expect(remembered()).toEqual(asha);
    expect(JSON.stringify({ ...window.localStorage })).not.toContain("google-token");
  });

  it("goes to the code step when Giddh asks for one", async () => {
    googleLogin.mockResolvedValue({ next: "verify", account: null });
    const user = userEvent.setup();
    render(<GoogleLoginButton clientId="client-1" />);
    await user.click(screen.getByTestId(TEST_IDS.googleLoginButton));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(ROUTES.verifyOtp));
    expect(remembered()).toBeNull();
  });

  it("offers the account used last, and a way to use another", async () => {
    writeStored(STORAGE_KEYS.lastGoogleAccount, asha);
    const user = userEvent.setup();
    render(<GoogleLoginButton clientId="client-1" />);
    const account = await screen.findByTestId(TEST_IDS.googleAccountButton);
    expect(account).toHaveTextContent("Asha Rao");
    expect(account).toHaveTextContent("asha@example.com");
    expect(account).toHaveAccessibleName("Continue with Google as Asha Rao, asha@example.com");
    expect(screen.queryByTestId(TEST_IDS.googleLoginButton)).not.toBeInTheDocument();

    await user.click(account);
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(requestGoogleToken).toHaveBeenLastCalledWith("client-1", {
      loginHint: "asha@example.com",
    });

    await user.click(screen.getByTestId(TEST_IDS.googleUseAnother));
    await waitFor(() => expect(requestGoogleToken).toHaveBeenCalledTimes(2));
    expect(requestGoogleToken).toHaveBeenLastCalledWith("client-1", { selectAccount: true });
  });

  it("keeps the remembered account after log-out clears a person's data", async () => {
    writeStored(STORAGE_KEYS.lastGoogleAccount, asha);
    clearUserStorage();
    render(<GoogleLoginButton clientId="client-1" />);
    expect(await screen.findByTestId(TEST_IDS.googleAccountButton)).toBeInTheDocument();
  });

  it("ignores a stored value that is not an account", async () => {
    writeStored(STORAGE_KEYS.lastGoogleAccount, { name: "x", email: "not-an-email" });
    render(<GoogleLoginButton clientId="client-1" />);
    expect(screen.getByTestId(TEST_IDS.googleLoginButton)).toBeInTheDocument();
  });

  it("says nothing when the person closes Google's window", async () => {
    requestGoogleToken.mockRejectedValue(new GoogleSignInError(GOOGLE_SIGN_IN_FAILURE.closed));
    const user = userEvent.setup();
    render(<GoogleLoginButton clientId="client-1" />);
    await user.click(screen.getByTestId(TEST_IDS.googleLoginButton));
    await waitFor(() => expect(screen.getByTestId(TEST_IDS.googleLoginButton)).toBeEnabled());
    expect(toastError).not.toHaveBeenCalled();
    expect(googleLogin).not.toHaveBeenCalled();
  });

  it.each([
    [GOOGLE_SIGN_IN_FAILURE.blocked, text.googleBlocked],
    [GOOGLE_SIGN_IN_FAILURE.notLoaded, text.googleLoadFailed],
    [GOOGLE_SIGN_IN_FAILURE.refused, text.googleFailed],
  ])("explains a pop-up that gave no token: %s", async (reason, message) => {
    requestGoogleToken.mockRejectedValue(new GoogleSignInError(reason));
    const user = userEvent.setup();
    render(<GoogleLoginButton clientId="client-1" />);
    await user.click(screen.getByTestId(TEST_IDS.googleLoginButton));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith(message));
    expect(googleLogin).not.toHaveBeenCalled();
  });

  it("shows why sign-in failed and remembers nobody", async () => {
    googleLogin.mockRejectedValue(new Error("boom"));
    const user = userEvent.setup();
    render(<GoogleLoginButton clientId="client-1" />);
    await user.click(screen.getByTestId(TEST_IDS.googleLoginButton));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith(text.loginFailed));
    expect(replace).not.toHaveBeenCalled();
    expect(remembered()).toBeNull();
  });
});
