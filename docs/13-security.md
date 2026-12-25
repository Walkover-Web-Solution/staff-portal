---
covers:
  - "src/proxy.ts"
  - "src/lib/auth/**"
  - "src/lib/api/route-handler.ts"
  - "src/lib/api/log.ts"
  - "src/lib/files/image-type.ts"
  - "src/config/env.ts"
  - "src/features/auth/forget-user.ts"
  - "src/app/api/companies/**"
  - "next.config.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# 13 Security

The data is protected in one place: our `/api` routes. Pages are plain shells with no
private data ([D15](decisions.md)). Everything below follows from that.

## Access Control

| Check                  | Where                                                                                                                                            | What it does                                                                                                                         | What it does not do                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Cookie present         | `src/proxy.ts:proxy`                                                                                                                             | Sends a visitor with no session cookie to `/login`, for every page not in `src/constants/routes.ts:PUBLIC_ROUTES`.                   | It does not open the cookie. A made-up cookie gets past it. It skips `/api/`, Next's own files and static files. |
| Session valid          | `src/lib/api/route-handler.ts:withSession`                                                                                                       | Unseals the cookie, checks it against `sessionSchema`, checks the expiry, renews when due. On failure: 401 and both cookies cleared. | —                                                                                                                |
| Company allowed        | `PUT /api/companies/selected`, `PUT /api/branches/selected`                                                                                      | Accepts a selection only if it is in the list Giddh returns for this user ([D12](decisions.md)).                                     | —                                                                                                                |
| Screen matches session | `src/features/companies/server.ts:assertWorkspace`                                                                                               | Answers 409 when the screen's company or branch is not the selected one.                                                             | —                                                                                                                |
| Receipt image          | `src/app/api/companies/[company]/images/[file]/route.ts`                                                                                         | Answers only for the selected company, and only image bytes.                                                                         | —                                                                                                                |
| Browser gates          | `src/features/companies/components/workspace-gate.tsx:WorkspaceGate`, `src/components/providers/session-ended-listener.tsx:SessionEndedListener` | Move the person to the right screen.                                                                                                 | **Not a safety check.** They are for navigation only.                                                            |

Rules:

- Every route that returns or changes data is wrapped in `withSession`. The five routes that are not (`otp-login`, `google-login`, `verify-otp`, `resend-otp`, `logout`) are listed in [12-api-guidelines.md](12-api-guidelines.md).
- Never add a session check or a redirect to a `page.tsx` or `layout.tsx`. Why: a server redirect was remembered by Next's router and broke the first click, and a shell with no data can be kept offline ([D15](decisions.md)).
- The app has no roles of its own. Giddh decides which claims a user gets; the app shows them as returned ([discovery.md](discovery.md) section 4).
- A cookie that is not valid gets a page with no data, then the sign-in screen. The smoke tests in `e2e/smoke.spec.ts` cover this and the 401 from every session route.

## Session Cookie

| Fact         | Value                                                                                                  | Source                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Name         | `pc_session`                                                                                           | `src/constants/cookies.ts:COOKIE`                           |
| Sealing      | iron-session `sealData` with `SESSION_PASSWORD` (32 characters or more, checked at first use)          | `src/lib/auth/session.ts:writeSession`, `src/config/env.ts` |
| Flags        | `httpOnly`, `sameSite: lax`, `secure` when `NODE_ENV` is production, path `/`                          | `src/lib/auth/session.ts`                                   |
| Lifetime     | Ends with the Giddh session: cookie max age and seal lifetime are both the time left until `expiresAt` | `writeSession`                                              |
| Holds        | The Giddh session id, its expiry, region, user, selected company and branch                            | `src/lib/auth/session-schema.ts:sessionSchema`              |
| Browser sees | Only `PublicSession` (no session id)                                                                   | `src/lib/auth/session-schema.ts:toPublicSession`            |

- **Sliding renewal ([D3](decisions.md)).** When less than `APP_CONFIG.session.renewWithinHours` is left, `src/lib/auth/renew-session.ts:renewIfNeeded` asks Giddh for a new session and rewrites the cookie. One renewal runs per session at a time; the guard is a map in server memory, so it is per server process. A failed renewal keeps the current session until it expires.
- **Ended session.** An expired cookie, a 401 from Giddh, or Giddh's `SESSION_EXPIRED_OR_INVALID` code all end in 401 and cleared cookies (`src/lib/api/route-handler.ts:errorResponse`).
- **Pending two-factor cookie.** `pc_2fa` is sealed the same way, `httpOnly`, and lives 10 minutes (`PENDING_TWO_FACTOR_MAX_AGE_SECONDS`). It holds the mobile number, country code and region between the sign-in call and the code entry. The page shows the number masked (`src/lib/auth/pending-two-factor.ts:maskContact`).
- `src/lib/auth/session.ts:readSession` returns `null` for a missing, tampered or wrongly shaped cookie.

## Secrets

Names only. Values and setup are in [15-environment-setup.md](15-environment-setup.md).

| Env var                                       | Secret?                                                              | Reaches the browser?                                         |
| --------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ |
| `SESSION_PASSWORD`                            | Yes. It seals both cookies.                                          | Never                                                        |
| `GIDDH_API_URL`, `GIDDH_API_URL_UK`           | No                                                                   | Never (the API host stays on the server, [D5](decisions.md)) |
| `MSG91_OTP_WIDGET_ID`, `MSG91_OTP_TOKEN_AUTH` | No. The widget needs both in the page ([D11](decisions.md)).         | Yes, by design                                               |
| `GOOGLE_CLIENT_ID`                            | No. Google's script needs it in the page. There is no client secret. | Yes, by design                                               |
| `MSG91_CHAT_WIDGET_ID`                        | No                                                                   | Not used by any code yet                                     |

- `process.env` is read only in `src/config/env.ts`, which starts with `import "server-only"`. ESLint blocks it elsewhere ([D8](decisions.md)).
- The project defines no `NEXT_PUBLIC_` variable. Do not add one for a secret. <!-- verify:ignore -->
- **The Embarko deploy key is not an app setting.** It lives only as the GitHub secret `EMBARKO_DEPLOY_TOKEN`, read by `.github/workflows/deploy.yml`. Whoever holds it can replace the live app, so it is never written to a file in the repo, a doc, a log or a deploy note. `scripts/deploy-embarko.mjs` hands it to `curl` in a private temporary file, not on the command line. A pull request, also one from a fork, cannot read it or start a deploy. Someone who can push a branch to this repository could read a repository-wide secret from a workflow on that branch, so keep the key as a secret of the GitHub environment `live`, with that environment limited to the `main` branch ([20-deployment.md](20-deployment.md)).
- Server-only modules (`src/lib/auth/session.ts`, `src/lib/api/giddh-client.ts`, `src/lib/api/route-handler.ts`, the feature `server.ts` files, and others) start with `import "server-only"`, so importing one into a client component fails the build. Keep that line when you add a server module.
- Never copy a real token, widget id, company id or person's email into code, tests, docs or logs.

## Data Access

- The app has no database. All data is Giddh's, read and written with the signed-in user's own session id, so a user reaches only what Giddh allows that user.
- The Giddh session id is sent only from our server, in the `Session-Id` header (`src/lib/api/giddh-client.ts`).
- Only fields named by a Zod schema go to the browser. Example: Giddh's upload answer echoes the whole file; the route returns only its id.
- **Receipt images go only through the BFF ([D5](decisions.md)).** Giddh's own image address answers without any session (Q18 in [discovery.md](discovery.md)). `GIDDH_API.receiptImage` builds that address but no code calls it; do not start using it. The image route reads the file with the session through `GIDDH_API.uploadedFile` instead.

### What Is Stored on the Device

Tokens are never stored on the device. Full detail is in [11-state-management.md](11-state-management.md).

| What                                                                                                          | Where                                                                                          | Removed                                                                                        |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Session id                                                                                                    | Sealed `httpOnly` cookie only                                                                  | Log-out, expiry, any 401                                                                       |
| Lists the app loaded (session summary, companies, branches, financial years, claims, payment modes, accounts) | IndexedDB store `OFFLINE_DB.cache`, written by `src/lib/api/persist-queries.ts:persistQueries` | Log-out; another person signing in; session ended. Ignored after 7 days.                       |
| Claims waiting to upload, with their photos                                                                   | IndexedDB store `OFFLINE_DB.outbox`                                                            | Log-out; another person signing in. **Kept** when the session ends, for the same person.       |
| Draft claim, last filters, last mode of payment                                                               | `localStorage` keys starting `sp:user:`, only through `src/lib/storage/local-store.ts`         | Log-out; another person signing in                                                             |
| Receipt photos that were opened                                                                               | Service worker cache `SW_CACHE.receipts` (60 at most)                                          | Log-out; another person signing in. **Not** removed when the session only expires.             |
| Page shells                                                                                                   | Service worker cache `SW_CACHE.pages`                                                          | Not removed. They hold no private data.                                                        |
| Theme (an "install dismissed" key is reserved, unused)                                                        | `localStorage` keys starting `sp:device:`                                                      | Kept. They describe the device.                                                                |
| The Google account that signed in last: name, email, photo address. Never a token.                            | `localStorage` key `sp:device:last-google-account`                                             | **Kept after log-out**, on purpose ([D19](decisions.md)). Replaced by the next Google sign-in. |

- The one function that removes a person's data is `src/features/auth/forget-user.ts:forgetUser`. If you add a new place that stores user data, add its clean-up there.
- The service worker never caches any other `/api` answer (`src/app/sw.ts`).
- A Google access token is used once and kept nowhere: the browser sends it to our route, and the route sends it to Giddh and to Google in a header, never in an address.
- Read stored values only through the checked wrapper, with a Zod schema. Never store the session, a token or a secret in `localStorage`, IndexedDB or the address.

## Response Headers and CSP

Set for every response in `next.config.ts` (`SECURITY_HEADERS`):

| Header                   | Value                                                          |
| ------------------------ | -------------------------------------------------------------- |
| `X-Content-Type-Options` | `nosniff`                                                      |
| `X-Frame-Options`        | `DENY` (the app cannot be shown inside a frame)                |
| `Referrer-Policy`        | `strict-origin-when-cross-origin`                              |
| `Permissions-Policy`     | camera for our own origin only; geolocation and microphone off |

Also: `poweredByHeader: false`, and `/sw.js` is served with `Cache-Control: no-cache, no-store, must-revalidate`. Receipt images are served with `Cache-Control: private`.

> [!WARNING]
> **The app sets no Content-Security-Policy.** It is waiting for the sign-in script hosts
> to be confirmed ([D9](decisions.md), Q2 in [discovery.md](discovery.md)). When one is
> added it must allow what the code already uses: the MSG91 script (`MSG91_WIDGET_SCRIPT_URL`)
> and whatever that widget loads, the inline theme script (`THEME_INIT_SCRIPT` in
> `src/app/layout.tsx`, which needs a nonce or a hash), and `blob:` image previews of picked photos.

> [!TODO]
> Not determinable from the repository: whether the host adds `Strict-Transport-Security`
> or other headers. The app code sets none beyond the table above (looked in
> `next.config.ts` and `src/proxy.ts`). Needs a human.

## Input Handling

- **JSON bodies and queries** are parsed with Zod before use (`src/lib/api/route-handler.ts:parseJsonBody`, or `safeParse` on the query). A failure is a 400 with no detail.
- **Giddh's answers** are parsed with Zod too. An unknown shape is an error, not a pass-through.
- **Giddh paths** are built only in `src/constants/giddh-api.ts`, which URL-encodes every part. Never build a Giddh path by joining text in a route.
- **User text is never rendered as HTML.** The only `dangerouslySetInnerHTML` is the fixed theme script.
- **Error text.** Giddh's 5xx details are hidden. Giddh's 4xx message is shown as it is.

### Receipt Upload Checks

In `src/features/claims/server.ts:uploadReceipt`, before anything is sent to Giddh:

| Check                                                                              | Limit                                                      | On failure |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------- |
| A file is in the multipart field `file` and is not empty                           | —                                                          | 400        |
| Size                                                                               | `APP_CONFIG.receipts.maxBytes` (2 MB)                      | 413        |
| Type, read from the first 12 bytes by `src/lib/files/image-type.ts:sniffImageType` | JPEG, PNG or WebP (`acceptedMimeTypes`)                    | 415        |
| Receipts per claim                                                                 | `APP_CONFIG.receipts.maxFiles` (5), in `createClaimSchema` | 400        |

- The file name and the type the browser claims are **not** trusted. The bytes decide.
- The browser runs the same size and type checks first, and shrinks large photos ([D13](decisions.md)). That is for the person's benefit only; the server check is the real one.
- **Serving.** The image route sniffs the bytes again and sets `Content-Type` from them. Anything that is not an image is a 404, so a stored file can never run as a page on our address. `sniffImageType` also knows GIF, so a GIF already in Giddh is served, although upload refuses it.

## Logging

- The only server log call is `src/lib/api/log.ts:logServerError`. It runs for errors that are not an `AppError`.
- For a Zod error it logs up to 10 field paths and codes, never the values.
- For any other error it logs the error name **and its message**. So never put a token, a session id or a person's data into the message of an `Error` thrown on the server.
- Never log a request body, a cookie, a header, a Giddh answer or a file id. There is no logging in the browser code.

## Threat Model Notes

Each note is backed by the code or a recorded decision.

| Risk                                                                                                                                       | Status                                                                                                                              | Evidence                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Shared device.** Someone with the unlocked device can read saved claims offline until log-out.                                           | Accepted by the owner. Log-out and a different person signing in remove everything.                                                 | [D15](decisions.md), `forgetUser`, `src/components/providers/offline-provider.tsx` |
| **Giddh checks the request origin.** It picks the white-label tenant from `Origin` and refuses a domain it does not know.                  | Calls go through our server. Do not move calls to the browser until Giddh registers our domains.                                    | [D16](decisions.md)                                                                |
| **Session id theft by script.**                                                                                                            | The id is only in an `httpOnly` cookie and server memory. No CSP yet (see above).                                                   | `src/lib/auth/session.ts`                                                          |
| **Third-party script on the sign-in page.** The MSG91 script is loaded from MSG91's host with no integrity attribute and runs in our page. | Open until a CSP exists. It cannot read the session cookie.                                                                         | `src/features/auth/lib/msg91-widget.ts:loadMsg91Widget`                            |
| **Cross-site requests.** The BFF has no CSRF token and no `Origin` check.                                                                  | Covered only by `sameSite: lax` on the cookie, which keeps it off cross-site `POST` and `PUT`. Keep every change of data off `GET`. | `src/lib/auth/session.ts`, `src/app/api/`                                          |
| **Another tab switched company.**                                                                                                          | 409 instead of the other company's data.                                                                                            | [D12](decisions.md), `assertWorkspace`                                             |
| **Receipt file ids.** A file id plus the company name is enough to read the image from Giddh's own open address.                           | Not fixable here (Q18). Our app never links to that address. Treat file ids as private: no logs, no shared links.                   | [discovery.md](discovery.md) section 8                                             |
| **Replayed sign-in.** An MSG91 token works once.                                                                                           | Never retry or replay the sign-in call.                                                                                             | [D2](decisions.md)                                                                 |
| **Double create.**                                                                                                                         | A create is never re-sent by the browser; the server's one exception is in the doc linked here.                                     | [12-api-guidelines.md](12-api-guidelines.md)                                       |
| **Rate limiting.** The BFF has none; `HTTP_STATUS.tooManyRequests` is defined but unused.                                                  | Limits on codes and sign-in attempts are left to MSG91 and Giddh.                                                                   | `src/constants/http.ts`                                                            |
| **Production data.**                                                                                                                       | Only the test API is used.                                                                                                          | [D1](decisions.md)                                                                 |

> [!TODO]
> Not determinable from the repository: a hard maximum session age, and whether security
> wants one. [D3](decisions.md) names it as a reason to revisit sliding renewal. Needs a human.
