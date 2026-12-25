---
covers:
  - "src/features/auth/**"
  - "src/config/otp-widget.ts"
  - "src/app/api/auth/otp-login/route.ts"
  - "src/app/(auth)/login/**"
verified_at: adac69e
verified_on: 2026-12-25
---

# MSG91 OTP Widget

A third-party sign-in window. MSG91 sends a one-time code to the person's email or mobile,
checks it in the browser, and hands our page an access token. Giddh turns that token into
a session ([D2](../decisions.md)).

> [!WARNING]
> **The token works once.** A replayed token gets 401 "Invalid access token provided."
> from Giddh. Never retry or replay the sign-in call. And the widget must belong to the
> MSG91 account that the Giddh API host checks tokens against: a widget from another
> account is refused with the same 401 ([D11](../decisions.md), Q19 in [discovery.md](../discovery.md)).

## Role

MSG91 proves that the person owns an email address or a mobile number. It is not the
source of truth for users or sessions; Giddh is
([giddh-api.md](giddh-api.md)). Our server never calls MSG91. Only the browser does,
through MSG91's own script.

## Connection

- **Env var(s):** `MSG91_OTP_WIDGET_ID` and `MSG91_OTP_TOKEN_AUTH`. Names only here; setup is in [15-environment-setup.md](../15-environment-setup.md).
- **Client:** `src/features/auth/lib/msg91-widget.ts`, used only by `src/features/auth/components/otp-login-button.tsx:OtpLoginButton`.
- **Auth:** the widget id and token-auth are handed to the widget in the page. Both are public by design (`src/config/otp-widget.ts`).
- **Access posture:** browser only. We read one value back: the access token.

How the settings reach the page ([D11](../decisions.md)):

1. `src/config/otp-widget.ts:getOtpWidgetConfig` reads both env vars **per request**, after `connection()`. Why: changing the host's env vars then needs a restart, not a rebuild.
2. The sign-in page (`page.tsx` under `src/app/(auth)/login/`) calls it inside `<Suspense>` and passes the two values to `OtpLoginButton` as props.
3. Later, a white-label tenant's own widget will override the env values ([D6](../decisions.md)). Not built yet.

`MSG91_CHAT_WIDGET_ID` is a different MSG91 product (chat). The env schema accepts it, but no code uses it; "Chat with us" is left out until an id exists ([D13](../decisions.md)).

## Entities / Tables / Endpoints

| Name                       | Purpose                                                                           |
| -------------------------- | --------------------------------------------------------------------------------- |
| `MSG91_WIDGET_SCRIPT_URL`  | MSG91's widget script. Added to the page as a `<script>` tag, once per page load. |
| `window.initSendOTP`       | The global function the script defines. Calling it opens the widget.              |
| `POST /api/auth/otp-login` | Our BFF route that receives the token (`src/app/api/auth/otp-login/route.ts`).    |
| `POST /v2/auth-login`      | The Giddh call the route makes with the token.                                    |

## Schema / Shape

```ts
// What we pass to window.initSendOTP
{
  widgetId: string,     // MSG91_OTP_WIDGET_ID
  tokenAuth: string,    // MSG91_OTP_TOKEN_AUTH
  success: (data: { type?: string; message?: unknown }) => void,
  failure: (error: unknown) => void,
}

// On success, the access token is data.message (a text value).
// We send it once:  POST /api/auth/otp-login  { "accessToken": "<data.message>" }
// The route answers { "next": "home" }  or  { "next": "verify" }  (two-factor needed).
```

```mermaid
sequenceDiagram
  participant P as Sign-in page
  participant M as MSG91 widget
  participant B as BFF otp-login
  participant G as Giddh
  P->>M: load script, then initSendOTP on click
  M-->>P: success(data), token in data.message
  P->>B: POST accessToken (once)
  B->>G: POST /v2/auth-login
  G-->>B: session, or two-factor challenge
  B-->>P: next = home (session cookie set) or verify (2FA cookie set)
```

After `verify`, the person types the code Giddh sent on the page at `/login/verify`. That
step is Giddh's two-factor check, not MSG91.

## Functions We Call

| Function                                                | Returns                                                                                                                                                                   | Used by                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `src/features/auth/lib/msg91-widget.ts:loadMsg91Widget` | A promise that settles when the script is loaded. Rejects if the script fails or does not define `initSendOTP`. A failed load is forgotten, so the next call tries again. | `OtpLoginButton`, when it mounts            |
| `src/features/auth/lib/msg91-widget.ts:openMsg91Widget` | A promise of the access token. Rejects when the widget reports a failure or gives no token.                                                                               | `OtpLoginButton`, on click                  |
| `src/features/auth/lib/msg91-widget.ts:accessTokenFrom` | The token from `data.message`, or `null` if it is missing, empty or not text. Unit-tested in `src/features/auth/lib/msg91-widget.test.ts`.                                | `openMsg91Widget`                           |
| `src/features/auth/api.ts:authApi` (`otpLogin`)         | `OtpLoginResult`                                                                                                                                                          | `OtpLoginButton`, after the widget succeeds |

## Degradation

| Situation                                      | What the person sees                                                       | Where                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Either env var is missing                      | "Sign-in is not set up yet. Please contact support." instead of the button | `getOtpWidgetConfig` returns `null`; `messages.auth.loginNotConfigured`   |
| The script is still loading                    | The button, disabled, reading "Loading sign-in…"                           | `messages.auth.loginWidgetLoading`                                        |
| The script cannot load (offline, blocked)      | "Sign-in could not load. Check your connection and reload the page."       | `messages.auth.loginWidgetFailed`                                         |
| The person closes the widget, or MSG91 refuses | Nothing from us. The widget shows its own reason.                          | The `catch` in `OtpLoginButton`                                           |
| Giddh refuses the token                        | A toast with Giddh's own message                                           | A 401 on a sign-in call keeps Giddh's text ([giddh-api.md](giddh-api.md)) |
| Our route gets no token                        | 400                                                                        | The local `requestSchema` in the route                                    |

The other way to sign in is Google ([google-sign-in.md](google-sign-in.md)). Both end in the same Giddh session, through `src/lib/auth/finish-login.ts:finishLogin`.

## Limits to Know

- **Keyboard focus ([D17](../decisions.md)).** The widget draws its fields inside a frame that belongs to MSG91. Keys pressed inside a frame do not reach our page, so the Tab loop in `src/lib/keyboard/focus-loop.ts` cannot keep focus inside the widget or move it for the person. Do not try to fix this from our side. Our own dialogs are covered.
- **No Content-Security-Policy yet.** When one is added it must allow the MSG91 script host and whatever the widget loads ([13-security.md](../13-security.md)).
- **The script runs in our page.** It is loaded from MSG91 with no integrity check. It cannot read the session cookie, which is `httpOnly`.
- **What the widget offers** (email, mobile, code length) is set in the MSG91 account, not in this repo. The first widget tried was email only with 4-digit codes ([discovery.md](../discovery.md) section 9).

> [!TODO]
> Not determinable from the repository: the frames and hosts the MSG91 widget loads at run
> time (needed to write the CSP), and whether the widget always calls `failure` when the
> person closes it. Looked in `src/features/auth/lib/msg91-widget.ts`; the widget's own code
> is not in the repo. Needs a human or a check in a real browser.
