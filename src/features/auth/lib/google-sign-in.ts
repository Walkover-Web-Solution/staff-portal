import {
  GOOGLE_SIGN_IN,
  GOOGLE_SIGN_IN_FAILURE,
  type GoogleSignInFailure,
} from "@/constants/google";

type TokenResponse = { access_token?: string; error?: string };
type TokenFailure = { type?: string };

/** The part of Google's token client settings that we use. */
type TokenClientConfig = {
  client_id: string;
  scope: string;
  callback: (response: TokenResponse) => void;
  error_callback: (failure: TokenFailure) => void;
  login_hint?: string;
  prompt?: string;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: TokenClientConfig) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

/** Google's own names for a pop-up that was closed or could not open. */
const POPUP_FAILURE: Record<string, GoogleSignInFailure> = {
  popup_closed: GOOGLE_SIGN_IN_FAILURE.closed,
  popup_failed_to_open: GOOGLE_SIGN_IN_FAILURE.blocked,
};

/** Thrown when the pop-up gives no token. `reason` says why, so the screen can say the right thing. */
export class GoogleSignInError extends Error {
  constructor(readonly reason: GoogleSignInFailure) {
    super(`Google sign-in: ${reason}`);
    this.name = "GoogleSignInError";
  }
}

const tokenClient = () =>
  typeof window === "undefined" ? undefined : window.google?.accounts?.oauth2;

let loading: Promise<void> | undefined;

/** Loads Google's script once per page. Rejects if it fails to load, and may then be tried again. */
export function loadGoogleSignIn(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("browser only"));
  if (tokenClient()) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_SIGN_IN.scriptUrl;
    script.async = true;
    script.onload = () => (tokenClient() ? resolve() : reject(new Error("google script missing")));
    script.onerror = () => {
      script.remove();
      reject(new Error("google script failed to load"));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

export type GoogleTokenOptions = {
  /** Offer this account first: the one that signed in here last. */
  loginHint?: string;
  /** Show Google's account list, to sign in as somebody else. */
  selectAccount?: boolean;
};

/**
 * Opens Google's pop-up and resolves with the access token. It must be called
 * straight from a click, with nothing awaited before it, or the browser stops
 * the pop-up. Rejects with GoogleSignInError.
 */
export function requestGoogleToken(
  clientId: string,
  { loginHint, selectAccount }: GoogleTokenOptions = {},
): Promise<string> {
  return new Promise((resolve, reject) => {
    const oauth2 = tokenClient();
    if (!oauth2) {
      reject(new GoogleSignInError(GOOGLE_SIGN_IN_FAILURE.notLoaded));
      return;
    }
    try {
      oauth2
        .initTokenClient({
          client_id: clientId,
          scope: GOOGLE_SIGN_IN.scope,
          ...(loginHint ? { login_hint: loginHint } : {}),
          ...(selectAccount ? { prompt: GOOGLE_SIGN_IN.promptSelectAccount } : {}),
          callback: (response) => {
            if (!response.error && response.access_token) resolve(response.access_token);
            else reject(new GoogleSignInError(GOOGLE_SIGN_IN_FAILURE.refused));
          },
          error_callback: (failure) =>
            reject(
              new GoogleSignInError(
                POPUP_FAILURE[failure.type ?? ""] ?? GOOGLE_SIGN_IN_FAILURE.refused,
              ),
            ),
        })
        .requestAccessToken();
    } catch {
      reject(new GoogleSignInError(GOOGLE_SIGN_IN_FAILURE.refused));
    }
  });
}
