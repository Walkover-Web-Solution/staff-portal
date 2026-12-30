---
covers:
  - "*"
verified_at: adac69e
verified_on: 2026-12-25
---

# Decisions

Each decision says what we chose, why, and what would change it.

> [!NOTE]
> A dated log. Add new entries at the end and never renumber or rewrite old ones; correct them with a new entry, as D18 does.
> Names in it describe the Giddh API, the Giddh panel and this code **as they were on each
> date**, so they are not checked against today's code. What is true today is in the docs
> listed in [README.md](README.md).

<!-- verify:ignore-start -->

## D1. Develop against the test API only (2026-12-19)

- **Choice:** dev and preview use `apitest.giddh.com`. Production hosts are configured but off until the test MCP and docs are verified.
- **Why:** the owner's instruction. The repo's own rule is the same: test first, never write to production without explicit approval.

## D2. OTP login uses the MSG91 widget and `POST /v2/auth-login` (2026-12-19, confirmed 2026-12-21)

- **Choice:** load the MSG91 `otp-provider.js` widget with `widgetId` and `tokenAuth` from env (D11). On success, send `{ accessToken: data.message }` to the BFF, which calls `v2/auth-login`.
- **Why:** this is the call the Giddh test panel makes (`login.component.ts:557-624`), and on 2026-12-21 it signed in on `apitest.giddh.com` with a token from widget `3368…3239` (MSG91 company 205968). The API usage guide names `v2/login`; it also exists on the test API and answers the same way to a missing or invalid token, but only `v2/auth-login` has been seen to succeed. MSG91 tokens work once: a replayed token gets 401 "Invalid access token provided.", so never retry or replay a sign-in call. Reading the ids from config keeps it white-label ready, as the panel does.
- **Revisit if:** the new widget returns its token differently (Q2).

## D3. Sliding session renewal in the BFF (2026-12-19)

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

## D5. Receipt images go through the BFF (2026-12-19)

- **Choice:** `<img>` points at `/api/companies/{c}/images/{file}`. The BFF streams the image from Giddh with the session header.
- **Why:** it keeps the API host and region server-side, works for white-label `apiDomain`, and doesn't depend on the image endpoint staying public.

## D6. White label: one `BrandConfig`, Giddh defaults in V1 (2026-12-19)

- **Choice:** every brand value (name, emails, Calendly, logos, colours, Google and MSG91 ids, API hosts) is read from one `BrandConfig`. V1 fills it with Giddh defaults. A later step loads it from `GET <apiUrl>white-label` per host, with a cache expiry. The manifest and icons come from a route handler.
- **Why:** the owner asked for white-label support, and the panel's rules forbid hard-coded brand text. Designing for it now avoids rewriting screens later.

## D7. The service worker never caches our API (2026-12-19, changed by D15)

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

## D12. Company, branch and claims list (2026-12-23)

- **Choice:**
  - The selected company and branch live in the sealed session cookie. The server accepts a selection only if it is in the list Giddh returns for the user, and choosing a company clears the branch.
  - Pages under `/petty-cash` need a company, and a branch when `branchCount > 1`. This check moved from the server to the browser in D15.
  - The browser reads the company name and claims from `/api/*`, never from the page itself, so a page kept by the service worker holds no private data (D7). Signing out clears the query cache.
  - `GET /api/claims` carries the company and branch the screen is showing. If another tab switched company, the server answers 409 instead of returning the other company's claims.
  - Status filters work on the claims loaded so far, as in the mobile app. "Load more" replaces infinite scroll, because a button works for keyboard and screen reader users.
  - A status or type we don't know is shown without a badge or label, never guessed (Q17).
- **Built later:** the spending chart, claim details, receipts and creating a claim (D13). Archived branches are listed as Giddh returns them (Q12).
- **Note:** the direct-API change (PR #7) also added a "D12". It was set aside, see D16.

## D13. Create claim, receipts, claim details, spending chart and menu (2026-12-25)

Sources: the two mobile guides, the live test in discovery §8, and Giddh's production API docs (`https://giddh.com/api/llms.txt`, read on 2026-12-25). The app still calls `apitest.giddh.com` only (D1).

- **Create claim.** `POST /api/claims` validates with `createClaimSchema` and sends the mobile app's body to `pettycash-manager/generate?entryType=expense|sales`. The three checks are the mobile app's: a payment mode, at least one account, every amount above zero. A create is never retried, because a retry could make the claim twice. Giddh's own error text is shown as it is.
  - **Receipt key.** We send `attachedFileUniqueNames`, as the mobile app does and as the live test stored (§8). The production docs' example uses `attachedFiles`, and its own response shows no file stored. See Q20.
  - **Payment mode (Q16).** Still required and sent as `baseAccount`, as the mobile app does. The docs' sample response also comes back with an empty `particular` and `othersCategory: true`, so not storing it looks like how the API behaves, not a mistake in our call.
  - **Branch.** The docs say a claim without `branchUniqueName` goes to the head-office branch. D4 already sends the branch whenever the company has more than one.
- **Accounts for line items.** `v3/account-search` answers 50 rows a page and no page total (docs). The server reads page after page until a page comes back short (at most 40 pages) and keeps rows of type `ACCOUNT`. Search is done in the browser, as the mobile guide says. This closes Q13 for our use.
- **Receipts.** Up to 5 photos, 2 MB each, JPEG, PNG or WebP (Q7 is still open for other types). A photo uploads as soon as it is picked. The server checks the size and reads the first bytes to make sure it is one of those formats, whatever the file is called.
  - **Photos over 2 MB** are scaled down in the browser (longest side 2000 px, JPEG) before upload. Phone photos are usually larger than 2 MB, so without this most would be refused. Not in the mobile guide; it changes no API call.
  - **No clean-up.** A photo that was uploaded and then removed, or whose claim was never saved, stays in Giddh. No delete call is in scope.
- **Receipt images (D5, Q18).** `GET /api/companies/{c}/images/{file}` reads the file with the session from `ledger/upload/{file}` (documented, signed-in, base64), not from the public `image/{file}` URL. It answers only for the selected company, only image bytes, with `Cache-Control: private`.
- **Claim details (Q8).** Shown from the lists already loaded, as the mobile app does. Since D15 the lists are also saved on the device, so details survive a reload; a claim that is in no loaded list still says to open it from the list. `pettycash-manager/ledger/{id}` is not used: the docs call it "for admin" and a plain employee's access is unverified.
- **List rows** show a receipt count, not a thumbnail. Each thumbnail would download a full-size photo, up to 50 a page.
- **Spending chart (Q6).** Built from the claims loaded so far: expenses only, by status, total = approved + pending + rejected. It says so when more claims can still be loaded. Whether rejected amounts belong in the total is still Q6.
- **Menu.** Name and email, switch company and branch, schedule a meeting, sales and support emails (open the mail app or copy), log out. "Chat with us" is left out until a chat widget id exists (S1). The header never starts the session request itself; the page does (see below).
- **Pages kept hidden by Next.** With Cache Components, a page you leave stays mounted and hidden. So: a half-written claim survives a look at another screen; a saved or discarded claim is replaced by an empty form; a draft is dropped when the company or branch changes; element ids come from `useId`; tests look only at the visible page. A request started from the header could finish before the page below it hydrated and break hydration, so the header reads the session only once the menu is open.
- **Who sees a claim.** The docs say `client-report` returns the user's own claims and also claims other people made on accounts shared with the user, so details show "Created by".

**Checked:** 53 unit tests, 14 smoke tests, and a 40-step browser run against a stand-in Giddh server (form, upload, shrink, paging, save, details, guards). **Not checked:** a real claim on `apitest.giddh.com` with these screens.

## D14. Fixes from the live end-to-end test (2026-12-25)

The test and its findings are in discovery §11.

- **Approved claims.** `fileNames` may hold nulls; they are dropped. An approved claim therefore shows no receipts, because Giddh no longer returns them.
- **One unreadable row never hides the list.** Each row is checked on its own; a row in an unknown shape is left out and its field paths are logged.
- **Server errors are logged.** Any error that is not one of ours is written to the server log with the route. Only error names and field paths are logged, never tokens or user data. Next's own signals are passed on untouched (`unstable_rethrow`).
- **Claims are always fresh.** The claims list asks Giddh again when the list is opened again and when the browser tab gets focus. Other data keeps its 30 seconds.
- **Session read.** `readSession` calls `io()` before unsealing, so Next treats the clock read as request-time work (Cache Components).
- **Payment modes are sorted by name**, because Giddh's order changes between calls.
- **Not changed:** a claim may still have several accounts, as in the mobile app, although Giddh changes its total on approval (Q22). Limiting a claim to one account would be a product decision.

## D15. Offline use, remembered state, theme, install, camera and keyboard (2026-12-25)

Asked for by the product owner on 2026-12-25. None of this changes a Giddh API call.

- **Pages are plain shells; the sign-in and company checks run in the browser.**
  - Before: every page under `/petty-cash` checked the session on the server and redirected. After sign-in the app asked for `/petty-cash`, the server answered "go to `/companies`", and Next's router remembered that answer. The first click on a company was sent back to `/companies` by that memory. This was the "first click does nothing" bug.
  - Now: pages hold no private data and are the same for everyone. `proxy.ts` still turns away a visitor with no session cookie. Every `/api` route still checks the session and the selected company on the server; that is where the data is protected, and it has not changed. `WorkspaceGate` sends a signed-in person without a company to `/companies` (or `/branches`). A cookie that is not valid gets a page with no data and then the sign-in screen (smoke-tested).
  - Claim details moved from `/petty-cash/{id}` to `/petty-cash/claim?id={id}`, one fixed page, so it can be kept for offline use. Both new-claim pages are built ahead of time.
- **Offline: what is kept, and where (this changes D7).**
  - D7 kept nothing, because a device may be shared. The owner now wants saved claims to be visible offline, so:
  - _Page shells_ are kept by the service worker (`app-pages`, newest when online, saved copy when not). They are fetched once after sign-in. In-app page data (`RSC` requests) is never cached; offline, Next falls back to a full page load, which is served from the shells.
  - _Lists_ the app has loaded (session summary, companies, branches, financial years, claims, payment modes, accounts) are saved by the app in IndexedDB and read back on start. Saved data older than 7 days is ignored. No token is ever stored; the session stays in the httpOnly cookie.
  - _Receipt photos_ that were opened are kept by the service worker (`receipt-images`, 60 at most).
  - The service worker still never caches any other `/api` answer.
  - **Removal.** Log-out deletes saved lists, waiting claims, drafts, filters and receipt photos. If a different person signs in on the device, the same is deleted before anything is shown. When the server says the session ended, the saved lists go; a draft and waiting claims stay for the same person.
  - **Risk accepted:** until log-out, someone with the unlocked device can read the saved claims without a connection. A person who shares a device should log out.
- **Claims written offline (the outbox).**
  - Without a connection, Save keeps the claim and its photos on the device (IndexedDB). It is shown in its own "Waiting to upload" block above the list, never mixed into the real claims, and the menu's log-out warns about it.
  - It is sent when the connection returns, when the app opens, or with "Upload now": photos first, then the claim, one claim at a time, oldest first, only for the selected company and branch (the server refuses a claim for any other).
  - **Never sent twice by itself.** If the connection drops while the claim itself is being sent, we cannot know whether Giddh got it (the create call has no idempotency key that we know of). The claim is marked "Not confirmed" and the person checks the list and chooses "Send again" or "Remove". A photo upload is safe to repeat and is retried. If Giddh refuses a claim, its reason is shown and the next claim is tried.
  - A photo picked offline in a form that is still open uploads by itself when the connection returns.
- **Filters in the address.** Period, custom dates and status on the claims list, and the search text on the company and branch lists, are query params (`period`, `from`, `to`, `status`, `q`), written with `history.replaceState`. Only values that differ from the default are written. A reload or a shared link shows the same view.
- **Remembered on the device (localStorage, through one checked wrapper).** Theme (kept after log-out, it describes the device). Per person, company and branch: the last claims filters, the mode of payment used last, and the claim being written (per type; photos already uploaded are kept, a photo still waiting for a connection is not). The address wins over a remembered filter. Everything read back is checked with Zod, so an old value can never break a screen.
- **Theme.** System (default), light or dark, chosen in the menu. A small inline script sets it before the first paint, so there is no flash. In dark mode the brand colour is lightened so it still passes contrast.
- **Install button.** Shown in the header and on the sign-in page only when the browser can install (`beforeinstallprompt`), or as "Add to Home Screen" steps on iPhone and iPad, which have no install prompt. Hidden once installed or when opened as an installed app. The manifest also offers "New expense" and "New income" shortcuts.
- **Camera.** "Take photo" sits beside "Choose photos". On a phone or tablet it opens the device's camera (`capture="environment"`). On a computer it opens an in-app camera (`getUserMedia`), which is on only while that dialog is open. The photo goes through the same size and type checks as any other.
- **Keyboard.** Arrow keys, Home and End move through the company, branch, claim-type, claims, account, receipt and menu lists, the status choices and the theme choice; Space opens a focused row; Enter in a search box takes the first match; left and right arrows page through receipts. Tab, Shift+Tab, Enter and Esc work as the browser and dialogs do them.
- **Phone layout.** The main action of a screen (New claim, Save claim) is a full-width bar at the bottom, inside the safe area; the header stays at the top; the status choices scroll sideways instead of wrapping.
- **Not done / to know:**
  - Lists are written to the device a moment after they load (at most every 0.3 s). Closing the page inside that moment can lose that one update; the next load fetches it again.
  - Waiting claims of another company are sent only after that company is selected.
  - Details of a claim opened before it was approved still show the old status until the list is opened again (as before).
  - iOS: not tested on a real iPhone. The install steps and camera field follow Safari's documented behaviour.

**Checked:** 79 unit tests, 18 smoke tests, the earlier 41-step browser run, and a new 53-step run against the stand-in Giddh server covering first click, search, filters, theme, keyboard, camera, drafts, install button, offline viewing, offline save, sync after reconnecting, and log-out clean-up. **Not checked:** the live site, a real phone, Lighthouse.

## D16. `main` goes back to calls through our own server (2026-12-25)

- **What happened.** PR #7 (browser calls Giddh directly) was merged into `main` on 2026-12-21. Sign-in then failed on `staff.giddh.com`: Giddh looks up the white-label tenant from the request's `Origin` and answered "White label with domain … not found" for our domain. On 2026-12-22 the live site was rolled back to the version before PR #7, and everything since (D12 to D15) was built on that version.
- **Choice.** The pull request that brings D12 to D15 into `main` keeps the server-side calls and leaves out PR #7's code. Nothing is lost: the direct-call work is commit `776e123` in the history.
- **When to come back to it.** Once the Giddh backend registers `staff.giddh.com` (and any other domain we serve) as an allowed origin. Offline use (D15) keeps working either way, because it stores what the browser has loaded, not how it was loaded.

## D17. Tab stays inside the app (2026-12-25)

Asked for by the product owner on 2026-12-25: after the last button, Tab went to the browser's own buttons.

- **Choice.** Tab on the last control goes to the first one, and Shift+Tab on the first goes to the last. While a dialog is open (menu, log-out question, camera, install steps) the loop is that dialog; the page behind cannot be reached until it closes. One listener does this for every screen (`src/lib/keyboard/focus-loop.ts`), so no screen has to set it up.
- **What counts as a control.** What a person can see and use: not disabled, not hidden, not on a page that Next keeps mounted but hidden, and not a control that only the arrow keys reach (D15).
- **Dialogs.** Radix dialogs already keep the focus inside. The listener steps back when a dialog has handled the key, and covers the case where focus ends up behind the dialog.
- **Not a keyboard trap (WCAG 2.1.2).** The browser's own shortcuts for its address bar and toolbar still work, and Esc closes every dialog.
- **Not covered.** Fields drawn by another company's script inside a frame, such as the MSG91 sign-in window: keys pressed inside a frame do not reach our page.

**Checked:** 17 unit tests, a smoke test on the sign-in page, and a browser run over the claims list, the menu, the log-out question, the camera and the new-claim form, on phone and desktop sizes.

## D18. Corrections to earlier entries (2026-12-25)

Found while writing the doc set on 2026-12-25. The entries above are left as written; this is what is true at commit `adac69e`.

- **D1, "dev and preview".** There is one live environment and no preview or staging ([20-deployment.md](20-deployment.md)).
- **D7 and D9, service worker.** D9's "built by a route at run time" was replaced by D10, and D7's "pages use the defaults" by the page-shell rules of D15.
- **D9, "light theme only".** Replaced by D15: system, light and dark.
- **D9, `requireSession()`.** Removed in D15. Pages do no server check; every data route checks the session.
- **D8, "enforced by lint".** Lint enforces two rules: environment variables only in the env file, and no `fetch` in pages, layouts and components. The other rules (routes, text, test ids and keys in one place) are review rules, written in [docs/AGENTS.md](AGENTS.md).
- **D13, "a draft is dropped when the company or branch changes".** It is not dropped. Each company, branch and claim type has its own draft, and it comes back when that company is selected again (D15).
- **D13, "a create is never retried".** True in the browser. On the server, the Giddh client sends any call once more when Giddh answers a failure with a short `retry-after`, the create included ([12-api-guidelines.md](12-api-guidelines.md)).
- **D14, "only error names and field paths are logged".** For an error that is not a data-shape error, the error's message is logged too.
- **D17, "a control that only the arrow keys reach".** Today that is only the theme choices. List rows stay Tab stops and also take arrow keys.
- **"Checked" lines of D13, D15 and D17.** The browser runs against a stand-in Giddh server were run from scratch files that are not in the repo. What the repo itself tests is in [19-testing.md](19-testing.md).

## D19. Google sign-in, with the last account remembered (2026-12-25)

- **Asked for:** "support Google login, same as the materiallion login page": a "Continue with Google" button, the account that signed in last shown as one button, and "Use another account".
- **Choice.** Google's own script opens its window and gives the page an access token for `email profile`, as materiallion and the Giddh panel do. Our route sends that token to Giddh at `GET /v2/signup-with-google` in the `Access-Token` header, the call the Giddh panel and the mobile app make (D-1 in discovery section 10). Giddh answers like any sign-in: a session, or its two-factor step. The OTP widget stays; the page offers both.
- **Different from materiallion, on purpose.**
  - Materiallion sends the token to its own admin sign-in API. This app signs in a Giddh user, so it calls the Giddh user endpoint.
  - Materiallion's page reads the Google profile itself, with the token in the address, and keeps the token in storage for a moment. Here the server reads the profile with the token in a header, and the token is never stored (rules 4 and 5).
  - "Use another account" asks Google for its account list. In materiallion it sends the old account as a hint again.
- **The last account stays after log-out.** Name, email and photo address are kept on the device under a `device:` key so the next visit starts with one press. This is the one piece of personal data that log-out does not remove. Signing in with another Google account replaces it. On a shared device the next person sees that name and email on the sign-in page; there is no "forget this account" control yet.
- **No client id, no button.** A white-label tenant without Google sign-in simply does not get the button (D6).
- **Not decided here.** Which Google client id the live site uses, and whether Giddh accepts a token from any client id. Both are open in [current-infrastructure/google-sign-in.md](current-infrastructure/google-sign-in.md).

**Checked:** unit tests for the pop-up helper, the profile reader, the route and the button; a browser run against a stand-in Giddh server with a stand-in for Google's script, on phone and desktop sizes, light and dark. Not checked: a real Google sign-in against the Giddh test API.

## D20. Merging into `main` deploys (2026-12-25)

- **Asked for:** "Setup on embarko when pr merge on github it deploy in embarko if possible".
- **Before.** Every deploy was by hand: a package made on a laptop and uploaded with a key kept there, after the owner's yes each time. `main` and the live site could differ, and did (D16).
- **Choice.** A second workflow, `.github/workflows/deploy.yml`, starts when CI passes on `main` and runs `scripts/deploy-embarko.mjs`, which packages the commit, uploads it to Embarko and waits until Embarko says it is live. Embarko has no GitHub link of its own; its docs name a workflow calling the deploy API as the way to do this.
- **The owner's yes moves to the merge.** There is one live environment and no staging, so merging is now the act that changes the live site. Agents still merge only when asked.
- **Only `main`, only its newest commit, only after CI.** A pull request cannot start a deploy or read the key. An old run started again deploys nothing; going back is a rollback in Embarko.
- **The key** is the GitHub secret `EMBARKO_DEPLOY_TOKEN` and nowhere in the repo. It belongs on the environment `live`, limited to `main`, so that only the workflow on `main` can read it.
- **Given up.** Embarko's check that a deploy was built on the version that is live: a workflow upload does not say what it was built on, so it replaces whatever is live. `main` is the one source, and hand uploads stop.
- **Left open for the owner.** GitHub can hold each deploy until a reviewer approves it (environment `live`, Required reviewers). Not turned on.

**Checked:** the script against a stand-in for Embarko's API on one machine (live, failed build, refused upload, wrong key, no key, server unreachable), its package compared file by file with the last hand upload, and a second reviewer's read of the workflow, whose findings are fixed. **Not checked before the merge:** the workflow itself, which GitHub runs only once it is on `main`, and a real upload from it.

## D21. The version live on 29 December becomes the code in git (2026-12-30)

- **Asked for:** "Move it back to v16 … v16 code is deploy in embarko directly, those code not sync with git, now open PR to sync it and live will be on v16".
- **What happened.** Embarko versions v14, v15 and v16 were uploaded from the Embarko dashboard on 2026-12-29 and never reached git. On 2026-12-30 the Deploy workflow was started by hand on an unchanged `main` and replaced v16 with the older code, as v17. v16 was restored in Embarko the same day, and Embarko lists the restore as v18.
- **Choice.** `src/`, `public/` and `scripts/` are v16's files exactly as Embarko kept them. What the deploy package leaves out (`docs/`, `e2e/`, `.github/` and the rest of `LEFT_OUT` in `scripts/deploy-embarko.mjs`) is absent from that copy on purpose, so git's own files stay.
- **What it adds.** A side menu with the company switcher; "Requests" as the word for claims on most screens; search, sorting, counts and a CSV download on the list; "Since your last visit"; progress and history on a claim; "Correct and send again", "Raise again" and "Copy a reminder"; a warning about a possible duplicate; and previews of nine parts that do not work yet.
- **Beyond parity, on purpose.** Several of these are not in the mobile app ([01-product-vision.md](01-product-vision.md)). The previews hold no figures and no working field, so no endpoint or data is made up.
- **One more Giddh call.** `GET /api/claims/{claim}` reads one claim in full. Giddh documents it for admins and access for a plain employee is still unverified (Q8), so a refusal is answered with `null` and never ends the session.
- **What it drops from the version before.** The "New claim" button on the list, the Today and Yesterday buttons on the date, the "Expense or income?" page as a step, the status row on claim details, the logo mark with the app name in the header, and the company bar above the list. Which of these come back is the owner's choice.
- **The reasons** behind the individual design choices were not recorded when v14 to v16 were made. They are not guessed here.
- **Still true from D20 at that point:** a merge replaces whatever is live. D22 changes this.

## D22. A deploy never replaces a version that is not in git (2026-12-30)

- **Why.** A deploy replaced v16, an upload from the Embarko dashboard that was in no commit (D21). It could be restored only because Embarko still had it.
- **Choice.** Before uploading, `scripts/deploy-embarko.mjs` reads the live version from Embarko and goes on only when the Deploy workflow put it there from a commit that is part of the one being deployed. The rule is `scripts/live-version.mjs:checkLiveVersion`. If Embarko does not answer, nothing is deployed.
- **Rollbacks and restarts.** Embarko lists each as a new deployment with another agent name, the version label of the upload it runs again, and `hasSource: false`. Its docs do not define that field; the meaning is read from the app's own list. If it is wrong, the deploy stops, which is the safe side.
- **A person can still replace it,** by naming the live version in "Run workflow". It is a name and not a tick box, so a yes for v18 can't replace a v20 that went live since. A merge can never do it.
- **The live id is sent as `X-Base-Deployment`,** so Embarko refuses the upload when something else goes live between the check and the upload. This is the check D20 gave up.
- **Given up.** After a dashboard upload, merges stop reaching the live site until someone acts. The red run is the signal.
- **Not covered.** Someone who uploads with the workflow's agent name and a label like its own passes the check. It guards against accidents, not against a person who holds the key.

**Checked:** 8 unit tests of the rule, and the whole script in 12 cases against a stand-in for Embarko on one machine, with the deployments of 2026-12-30 as Embarko listed them. **Not checked before the merge:** the workflow's new field and full checkout on GitHub, and Embarko's own refusal of an outdated base.

## D23. Request actions stay in view, and companies are listed A to Z (2026-12-30)

- **Asked for:** "The action button always visible no need to scroll", with the buttons at the top, and "Add icon left side of company name and company name must be sort in a-z order from UI".
- **Actions.** All the buttons of a request, "Correct and send again" included, are in one bar that sticks below the app header. On a phone it has two columns, so it takes two rows at most. A bar at the bottom, as other screens have on a phone, was not chosen because the owner asked for the top.
- **Companies.** Sorted in the browser, so a list saved for offline use is in order too. The case of a letter does not matter, and "Plan 2" comes before "Plan 10". Branches are left in Giddh's order: they were not asked for.

## D24. The live site uses Giddh's test Google client id (2026-12-30)

- **Asked for:** use the Google client id that already works on `vtest.giddh.com`, set it on Embarko, and show the last account the way that sign-in page does.
- **Choice.** `GOOGLE_CLIENT_ID` on Embarko is Giddh's test client id. It belongs with the Giddh test API this app uses (D1). It stays an environment variable, not a value in the code, so a white-label tenant can have its own (D6).
- **The last account needed no new code.** D19 already saves name, email and photo and shows them as one button with "Use another account". A smoke test now protects it.
- **Accepted for now.** Google refuses `https://staff.giddh.com` until it is added to the client's allowed origins, so the button leads to a Google error page there. The owner will add it later.

<!-- verify:ignore-end -->
