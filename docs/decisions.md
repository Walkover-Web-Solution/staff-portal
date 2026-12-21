# Decisions

Each decision says what we chose, why, and what would change it.

## D1. Develop against the test API only (2026-12-19)

- **Choice:** dev and preview use `apitest.giddh.com`. Production hosts are configured but off until the test MCP and docs are verified.
- **Why:** the owner's instruction. The repo's own rule is the same: test first, never write to production without explicit approval.

## D2. OTP login uses the MSG91 widget and `POST /v2/auth-login` (2026-12-19, confirmed 2026-12-21)

- **Choice:** load the MSG91 `otp-provider.js` widget with `widgetId` and `tokenAuth` from env (D11). On success, the browser sends `{ accessToken: data.message }` straight to Giddh's `v2/auth-login` (D12).
- **Why:** this is the call the Giddh test panel makes (`login.component.ts:557-624`), and on 2026-12-21 it signed in on `apitest.giddh.com` with a token from widget `3368…3239` (MSG91 company 205968). The API usage guide names `v2/login`; it also exists on the test API and answers the same way to a missing or invalid token, but only `v2/auth-login` has been seen to succeed. MSG91 tokens work once: a replayed token gets 401 "Invalid access token provided.", so never retry or replay a sign-in call. Reading the ids from config keeps it white-label ready, as the panel does.
- **Revisit if:** the new widget returns its token differently (Q2).

## D3. Sliding session renewal (2026-12-19, moved to the browser by D12)

- **Choice:** the session id stays in a sealed httpOnly cookie with its `expiresAt`. On any API request through the BFF:
  1. Already expired: clear cookies and return 401, and the app goes to `/login?reason=expired`.
  2. Less than 24 h left: call `PUT /users/{u}/increment-session` once (de-duplicated per session), then store the returned `body.session` and its new expiry.
  3. Giddh answers 401 or `SESSION_EXPIRED_OR_INVALID`: same as 1.
- **Why:** test sessions last 48 h. An installed PWA is opened now and then from the home screen, and a hard 48 h expiry would mean signing in with an OTP almost every visit. The Giddh Panel already renews the same way (`header.component.ts:1753`), so the backend supports it. A session that's left unused still expires on its own.
- **Confirmed by the test docs:** a 200 response returns a full login body with a new `session`, and a dead session returns 401 `SESSION_EXPIRED_OR_INVALID`.
- **Revisit if:** `increment-session` behaves differently on test (to check during the auth step, on the test API only), or security asks for a hard maximum session age.

## D4. Branch context follows the Giddh Panel (2026-12-19, provisional)

- **Choice:** when the selected company has more than one branch and a branch is chosen, the BFF adds `branchUniqueName=<branch>` to every company call. In company mode it adds none.
- **Why:** it's the only branch rule verified in the Giddh repo (`http.interceptor.ts:257`). What the mobile app does is unknown.
- **Revisit when:** Q5 is answered or a multi-branch test company is available.

## D5. Receipt images go through the BFF (2026-12-19, superseded by D12)

- **Choice:** `<img>` points at `/api/companies/{c}/images/{file}`. The BFF streams the image from Giddh with the session header.
- **Why:** it keeps the API host and region server-side, works for white-label `apiDomain`, and doesn't depend on the image endpoint staying public.

## D6. White label: one `BrandConfig`, Giddh defaults in V1 (2026-12-19)

- **Choice:** every brand value (name, emails, Calendly, logos, colours, Google and MSG91 ids, API hosts) is read from one `BrandConfig`. V1 fills it with Giddh defaults. A later step loads it from `GET <apiUrl>white-label` per host, with a cache expiry. The manifest and icons come from a route handler.
- **Why:** the owner asked for white-label support, and the panel's rules forbid hard-coded brand text. Designing for it now avoids rewriting screens later.

## D7. The service worker never caches API data (2026-12-19, rule updated by D12)

- **Choice:** `/api/*` is `NetworkOnly` in `src/app/sw.ts`, ahead of Serwist's default rules. Pages and static assets use Serwist's defaults. A failed page load shows the precached `/offline` page. The service worker is off in development.
- **Why:** claims and receipts are private, and a phone or office PC may be shared. V1 asks for an offline fallback, not offline data. Data is fetched in the browser through the BFF, so cached pages hold only the app shell.
- **Update flow:** `skipWaiting: false`. When a new version is waiting, a toast offers "Update now". The page reloads only after the user taps it, so a half-filled form is never lost. `reloadOnOnline` is off for the same reason.

## D8. Architecture rules are enforced by lint (2026-12-19)

- `process.env` is allowed only in `src/config/env.ts` (plus the Next, Playwright and service worker configs).
- `fetch` is not allowed in pages, layouts or components. The browser uses `lib/api/http-client.ts`, and the server uses `lib/api/giddh-client.ts`.
- Giddh paths live only in `constants/giddh-api.ts`, page URLs in `constants/routes.ts`, text in `messages/`, and test ids in `constants/test-ids.ts`.

## D9. Scaffold stack choices (2026-12-19)

- **Next.js 16.5 with Cache Components.** Anything that reads the session cookie renders inside `<Suspense>`. `proxy.ts` only checks that the cookie exists; `requireSession()` and `withSession()` validate it.
- **Session cookie:** sealed with iron-session, httpOnly, `SameSite=Lax`, `Secure` in production, and it expires with the Giddh session. The browser sees only `PublicSession` (user, company, branch, region), never the session id.
- **Serwist via `@serwist/turbopack`** with `esbuild-wasm`. Native esbuild needs an npm install script, which is not approved. Only `GET` and `generateStaticParams` are re-exported, because segment options aren't allowed with Cache Components. The worker is built at runtime on its first request in production.
- **shadcn/ui** uses the `radix-nova` preset with the light theme only (`next-themes` removed). Brand colours are CSS variables set from `BrandConfig` on `<html>`.
- **Icons in `public/icons` are placeholders** ("PC" on Giddh blue) until the real Giddh or tenant logos are supplied.
- **No CSP yet.** It is added once the script hosts for MSG91 and Google sign-in are confirmed (Q2), so it can list exactly those.

## D10. The service worker is built at build time (2026-12-19)

- **Choice:** `scripts/build-sw.mjs` runs after `next build`. It bundles `src/app/sw.ts` with esbuild-wasm, injects the precache list (Next static files, `public/`, and `/offline` with a new revision each build), and writes `public/sw.js`, which is served as a plain file with `Cache-Control: no-cache`. This replaces the `@serwist/turbopack` route handler from D9. `@serwist/turbopack` is still used for its worker defaults and React provider.
- **Why:** the route built the worker on its first request in production, which ran esbuild in the live server. On Embarko the esbuild process was stopped (most likely by the 256 MB memory cap), so `/serwist/sw.js` returned 500 and the service worker never registered. Building it once at build time also cuts the server's memory from about 177 MB to about 129 MB.
- **Checked:** locally on a production build, the worker registers from `/sw.js`, precaches 34 files including `/offline`, shows the offline page for an unvisited URL when the server is down, and never answers `/api/*` from a cache.

## D11. MSG91 widget settings come from env, read per request (2026-12-21)

- **Choice:** `MSG91_OTP_WIDGET_ID` and `MSG91_OTP_TOKEN_AUTH` are read by `getOtpWidgetConfig()` in `src/config/otp-widget.ts`, after `connection()`, inside `<Suspense>` on the sign-in page. They are no longer hardcoded in `BrandConfig`. If either is missing, the page shows "Sign-in is not set up yet" instead of the button.
- **Why:** the Giddh panel also takes its widget from per-environment settings, and the widget must match the API host. The first widget (`366c…3033`) was refused by `apitest.giddh.com` (Q19). Reading at request time means changing the host's env vars needs only a restart, not a rebuild.
- **Later:** when tenant settings load from the white-label API (D6), a tenant's widget overrides these env values.

## D12. The browser calls the Giddh API directly; the session lives in localStorage (2026-12-21)

- **Choice:** the app owner asked for every call to go from the browser straight to the Giddh API (for example `https://apitest.giddh.com/v2/auth-login`), not through our own `/api/*` routes. So:
  - `createGiddhClient()` in `src/lib/api/giddh-client.ts` is the only code that calls Giddh. It adds `lang`, `z` and `branchUniqueName` (D4) and the `Session-Id` header, and never retries (an MSG91 token works once, D2). Components get it through `GiddhClientProvider` and feature hooks such as `useAuthApi()`.
  - The Giddh host comes from env through the server: `getClientConfig()` (`src/config/client-config.ts`) reads it per request inside `<Suspense>` and passes it down as props, so only `env.ts` reads `process.env`.
  - The session (id, expiry, region, user, company, branch) is stored in `localStorage` (`pc_session`), as in the mobile app. The pending two-factor step lives in `sessionStorage` (`pc_2fa`) for 10 minutes.
  - Signed-in pages are guarded in the browser by `SessionGate`, which also renews the session when less than 24 h is left (D3). `proxy.ts`, every `/api/*` route, the sealed cookie and `iron-session` are removed, and so is `SESSION_PASSWORD`.
  - The service worker sends every cross-origin fetch to the network only, so Giddh responses are never cached (D7).
- **Why:** the owner's instruction on 2026-12-21. The Giddh test API allows calls from any origin (`Access-Control-Allow-Origin: *`).
- **Trade-off, accepted by the owner:** this replaces the original brief's rule that tokens live only in httpOnly cookies. The session id is now readable by any script on the page, so a cross-site scripting bug or a malicious browser extension could steal it, and it stays on the device until sign-out or expiry. Mitigations to add: a strict Content-Security-Policy once the script hosts are final (Q2), and no third-party scripts beyond the MSG91 widget.
- **Supersedes:** the BFF parts of D3, D5 (receipt images will load from Giddh with the session header) and D9 (session cookie, `proxy.ts`).
