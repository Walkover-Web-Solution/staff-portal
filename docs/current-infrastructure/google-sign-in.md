---
covers:
  - "src/features/auth/lib/google-sign-in.ts"
  - "src/features/auth/components/google-login-button.tsx"
  - "src/app/api/auth/google-login/route.ts"
  - "src/lib/auth/google-profile.ts"
  - "src/lib/auth/google-account-schema.ts"
  - "src/config/google.ts"
  - "src/constants/google.ts"
verified_at: ce1336a
verified_on: 2026-12-30
---

# Google Sign-In

Google proves who the person is and hands our page an access token. Giddh checks that
token and answers with a session, the same way it does for the OTP widget
([D19](../decisions.md)).

> [!WARNING]
> **Google's window must open straight from the press.** `requestGoogleToken` is called
> with nothing awaited before it. Put an `await` in front of it and browsers stop the
> pop-up. That is why the script is loaded when the button appears, not on the click.

## Role

Google is the proof of identity for this one way of signing in. It is not the source of
truth for users or sessions; Giddh is ([giddh-api.md](giddh-api.md)). We ask Google for two
things only: an access token for the scope `email profile`, and the name, email and photo
behind that token.

## Connection

- **Env var(s):** `GOOGLE_CLIENT_ID`. Name only here; setup is in [15-environment-setup.md](../15-environment-setup.md).
- **Client:** `src/features/auth/lib/google-sign-in.ts` in the browser, used only by `src/features/auth/components/google-login-button.tsx:GoogleLoginButton`. `src/lib/auth/google-profile.ts` on the server.
- **Auth:** the client id is handed to Google's script in the page. It is public by design. There is no client secret anywhere in this app.
- **Access posture:** the browser gets a token from Google and sends it once to our own route. Our server sends it to Giddh and to Google's userinfo address, and keeps it nowhere.

How the client id reaches the page ([D11](../decisions.md)):

1. `src/config/google.ts:getGoogleClientId` reads the env var **per request**, after `connection()`.
2. The sign-in page (`page.tsx` under `src/app/(auth)/login/`) calls it inside `<Suspense>`. With no client id it renders nothing: no button and no "or" line.
3. Later, a white-label tenant's own client id will override the env value ([D6](../decisions.md)). Not built yet.

**The client id must allow this site.** In the Google Cloud console, the OAuth client's
"Authorized JavaScript origins" must list every address the app is opened from, the local
one included. An address that is missing makes Google show an error page in its window
instead of the account list.

## Entities / Tables / Endpoints

| Name                             | Purpose                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GOOGLE_SIGN_IN.scriptUrl`       | Google's sign-in script. Added to the page as a `<script>` tag, once per page load.            |
| `window.google.accounts.oauth2`  | What the script defines. `initTokenClient` and then `requestAccessToken` open Google's window. |
| `POST /api/auth/google-login`    | Our BFF route that receives the token (`src/app/api/auth/google-login/route.ts`).              |
| `GET /v2/signup-with-google`     | The Giddh call the route makes, with the token in the `Access-Token` header.                   |
| `GOOGLE_SIGN_IN.userInfoUrl`     | Google's userinfo address. Our server reads name, email and photo from it.                     |
| `STORAGE_KEYS.lastGoogleAccount` | Where the browser remembers the account that signed in last.                                   |

## Schema / Shape

```ts
// What we pass to initTokenClient
{
  client_id: string,          // GOOGLE_CLIENT_ID
  scope: "email profile",
  login_hint?: string,        // the remembered email, on the account button
  prompt?: "select_account",  // on "Use another account"
  callback: (response: { access_token?: string; error?: string }) => void,
  error_callback: (failure: { type?: string }) => void,
}

// We send the token once:  POST /api/auth/google-login  { "accessToken": "<access_token>" }
// The route answers:
{
  next: "home" | "verify",    // verify = Giddh asked for its two-factor code
  account: { name: string; email: string; photoUrl?: string } | null,
}
```

```mermaid
sequenceDiagram
  participant P as Sign-in page
  participant O as Google window
  participant B as BFF google-login
  participant G as Giddh
  participant U as Google userinfo
  P->>O: requestAccessToken on click
  O-->>P: access token
  P->>B: POST accessToken (once)
  par
    B->>G: GET /v2/signup-with-google, Access-Token header
    G-->>B: session, or two-factor challenge
  and
    B->>U: GET userinfo, Authorization header
    U-->>B: name, email, photo (or nothing)
  end
  B-->>P: next, account (session cookie or 2FA cookie set)
  P->>P: remember account on the device
```

`account` is what Google's userinfo returned. When Google gives nothing in
`APP_CONFIG.googleProfileTimeoutMs`, it is the name and email of the user Giddh signed in,
without a photo. It is `null` only when both are missing, which happens on the two-factor
answer.

## Functions We Call

| Function                                                     | Returns                                                                                                        | Used by                              |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `src/features/auth/lib/google-sign-in.ts:loadGoogleSignIn`   | A promise that settles when the script is loaded. A failed load is forgotten, so the next call tries again.    | `GoogleLoginButton`, when it mounts  |
| `src/features/auth/lib/google-sign-in.ts:requestGoogleToken` | A promise of the access token. Rejects with `GoogleSignInError`, whose `reason` is a `GOOGLE_SIGN_IN_FAILURE`. | `GoogleLoginButton`, on click        |
| `src/features/auth/api.ts:authApi` (`googleLogin`)           | `GoogleLoginResult`                                                                                            | `GoogleLoginButton`, after the token |
| `src/lib/auth/google-profile.ts:fetchGoogleAccount`          | The account, or `null`. It never throws.                                                                       | `POST /api/auth/google-login`        |
| `src/lib/auth/finish-login.ts:finishLogin`                   | `OtpLoginResult`, after writing the session cookie or the two-factor cookie                                    | Both sign-in routes                  |

## The Remembered Account

After a sign-in the browser keeps `account` under `STORAGE_KEYS.lastGoogleAccount`, through
the storage wrapper and checked by `googleAccountSchema` on every read. The sign-in page
then shows that account as one button, and "Use another account" under it.

- It is a `device:` key, so **it stays after log-out**. That is its purpose: the next visit starts with one press. It is the one piece of personal data kept after log-out, by the owner's choice ([D19](../decisions.md)).
- It is never a token. The access token is not stored anywhere, in the browser or on the server.
- A photo address is kept only when it starts with `https://`. The picture falls back to the first letter of the name when there is no photo or it does not load.
- Signing in with another Google account replaces it. Signing in with the OTP widget leaves it as it is.

## Degradation

| Situation                                  | What the person sees                                                          | Where                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------ |
| `GOOGLE_CLIENT_ID` is not set              | No Google button. Sign-in by OTP is unchanged.                                | `getGoogleClientId` returns `null`         |
| The script did not load (offline, blocked) | On click, a toast: "Google sign-in could not load…". The load is tried again. | `GOOGLE_SIGN_IN_FAILURE.notLoaded`         |
| The browser stops the pop-up               | A toast asking to allow pop-ups for this site                                 | `GOOGLE_SIGN_IN_FAILURE.blocked`           |
| The person closes Google's window          | Nothing. Closing it is a choice.                                              | `GOOGLE_SIGN_IN_FAILURE.closed`            |
| Google refuses, or answers without a token | A toast: "Google sign-in did not finish. Please try again."                   | `GOOGLE_SIGN_IN_FAILURE.refused`           |
| Giddh refuses the token                    | A toast with Giddh's own message. Nobody is remembered.                       | A 401 on a sign-in call keeps Giddh's text |
| Google's userinfo does not answer          | Sign-in goes on. The remembered account has no photo.                         | `fetchGoogleAccount` returns `null`        |
| Our route gets no token                    | 400                                                                           | The local `requestSchema` in the route     |

## Limits to Know

- **Method and header follow the working clients, not the API docs.** Giddh's docs show `POST` with a Google profile in the body. The Giddh panel and the mobile app send `GET` with the token in `Access-Token`, and so do we (D-1 in section 10 of [discovery.md](../discovery.md)).
- **Region.** Sign-in uses the default region, like the OTP route, because choosing a region before sign-in is still open (Q4).
- **No Content-Security-Policy yet.** When one is added it must allow Google's script host, the hosts its window uses, and the host of the account photo ([13-security.md](../13-security.md)).
- **Keyboard focus ([D17](../decisions.md)).** Google's window is a separate browser window. Our Tab loop does not reach into it, and focus comes back to the page when it closes.

## The Client Id In Use

The live site uses Giddh's own **test** client id, the one the Giddh panel's test site
(`vtest.giddh.com`) and materiallion's test build use. It was set as `GOOGLE_CLIENT_ID` on Embarko
on 2026-12-30, by the owner's choice ([D24](../decisions.md)).

Google's own sign-in page was asked on 2026-12-30 which addresses that id accepts:

| Address                            | Google's answer |
| ---------------------------------- | --------------- |
| `https://vtest.giddh.com`          | accepted        |
| `https://test.giddh.com`           | accepted        |
| `http://localhost:3000`            | accepted        |
| `https://staff.giddh.com`          | **refused**     |
| `https://staff-portal.embarko.app` | **refused**     |

> [!WARNING]
> Until the two refused addresses are added to the client's "Authorized JavaScript origins", the
> button on the live site opens a Google error page ("register the JavaScript origin"). It
> needs no code change and no deploy: the button works as soon as Google applies the new list.
> On your machine only port 3000 works.

> [!TODO]
> Not checked: a full sign-in with a real Google account against the Giddh test API. Try it
> once the live address is allowed.
