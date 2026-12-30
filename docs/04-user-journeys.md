---
covers:
  - "src/app/**/page.tsx"
  - "src/features/**"
  - "src/components/providers/**"
  - "src/lib/pwa/**"
  - "src/lib/flash.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# 04 User Journeys

The journeys as the code implements them. Each one reads: trigger, screens (route and
component), state changes, API calls, outcome, then what can go wrong and how the person recovers.

- Routes and query params: [05-navigation.md](05-navigation.md).
- Error shapes and the shared loading, empty, error and offline states: [18-error-handling.md](18-error-handling.md).
- What is stored where: [11-state-management.md](11-state-management.md). BFF routes: [12-api-guidelines.md](12-api-guidelines.md).
- Every browser call below goes through `src/lib/api/http-client.ts:apiClient` to our own `/api` routes.

> [!TODO]
> The template asks for a **Persona** on each journey. Personas and business framing are
> human-owned and are not in the repository (looked in `README.md`, [discovery.md](discovery.md)
> and [decisions.md](decisions.md)). The journeys below leave the field out. Needs a human.

## How a page decides where you belong

Three journeys depend on this, so it is drawn once. `src/proxy.ts:proxy` only checks that
the cookie exists. `src/features/companies/components/workspace-gate.tsx:WorkspaceGate` does
the rest in the browser ([D15](decisions.md): a server redirect was remembered by the router).

```mermaid
flowchart TD
  A["Open /petty-cash, a claim or a new-claim form"] --> B{"pc_session cookie?"}
  B -- no --> L["/login"]
  B -- yes --> C["WorkspaceGate: GET /api/auth/session"]
  C -- "401" --> X["/login?reason=expired"]
  C -- "no company" --> D["/companies"]
  C -- "more than one branch, none chosen" --> E["/branches"]
  C -- "company and branch known" --> F["Screen renders"]
  D --> E
  D --> F
  E --> F
```

## Journey: Sign in with OTP

**Trigger:** a visitor with no `pc_session` cookie opens any page and `src/proxy.ts:proxy` sends them to `/login`. · **Outcome:** a sealed session cookie exists and the app opens `/petty-cash`.

1. `/login` renders `src/app/(auth)/login/page.tsx:LoginPage`. On the server it reads the widget settings with `src/config/otp-widget.ts:getOtpWidgetConfig` ([D11](decisions.md)) and renders `src/features/auth/components/otp-login-button.tsx:OtpLoginButton`.
2. The button loads the MSG91 script (`loadMsg91Widget`) and stays disabled until it is ready.
3. A tap calls `openMsg91Widget`. The person types their email or mobile and the OTP inside MSG91's own window. On success the widget returns an access token.
4. `POST /api/auth/otp-login` with `{ accessToken }`. The BFF calls Giddh `/v2/auth-login` ([D2](decisions.md)).
5. Answer `{ next: "home" }`: the BFF wrote the session cookie. The button calls `router.replace` to `/petty-cash` and `router.refresh`. The gate above takes over.
6. Answer `{ next: "verify" }`: Giddh asked for a second step (`AUTHENTICATE_TWO_WAY`). The BFF keeps the mobile number, country code and region in the sealed `pc_2fa` cookie for 10 minutes (`PENDING_TWO_FACTOR_MAX_AGE_SECONDS`) and the app opens `/login/verify`.
7. `/login/verify` renders `src/app/(auth)/login/verify/page.tsx:VerifyOtpPage`. It reads the pending cookie on the server and shows the masked number. `src/features/auth/components/verify-otp-form.tsx:VerifyOtpForm` takes a 4 to 6 digit code and calls `POST /api/auth/verify-otp` (Giddh `/v2/verify-number`). The BFF writes the session cookie, clears `pc_2fa`, and the app opens `/petty-cash`.
8. "Send a new code" calls `POST /api/auth/resend-otp` and shows a toast.

**State:** cookies only, with one exception: after a Google sign-in the account's name, email and photo address are remembered on the device for the next visit, never a token ([D19](decisions.md)).

**Edge cases:**

- Widget settings missing: the page shows "Sign-in is not set up yet" and no button. Script fails to load: an inline alert asks to reload.
- The person closes the widget, or MSG91 refuses: nothing happens in our UI; the widget shows its own reason.
- Giddh refuses the token: a toast shows Giddh's message. A token works once, so the call is never replayed ([D2](decisions.md)); the person taps the button again.
- Wrong code: Giddh's message appears under the field; the person can type again.
- `/login/verify` with no pending cookie redirects to `/login`. If the cookie expires while the form is open, verify and resend answer 401 "That took too long", which follows the expired-session journey below.
- A different person signs in on the same device: `src/components/providers/offline-provider.tsx:OfflineProvider` compares the stored owner (`STORAGE_KEYS.owner`) with the signed-in user and runs `src/features/auth/forget-user.ts:forgetUser` before anything of the first person is shown.
- **Google instead of the widget.** When a Google client id is set, the page also shows "Continue with Google" under an "or" line. Google's window gives a token, `POST /api/auth/google-login` sends it to Giddh, and steps 5 to 8 are the same. The whole flow, the remembered account and its failures are in [current-infrastructure/google-sign-in.md](current-infrastructure/google-sign-in.md).

## Journey: Session expires

**Trigger:** any `/api` call answers 401 with code `unauthorized`: the cookie is missing, unreadable or past its `expiresAt`, or Giddh says the session ended. · **Outcome:** the person is on the sign-in page and signs in again.

1. `src/lib/api/route-handler.ts:withSession` clears both cookies and answers 401.
2. `apiClient` fires the window event `SESSION_ENDED_EVENT` (`pc:session-ended`).
3. `src/components/providers/session-ended-listener.tsx:SessionEndedListener` clears the query cache and calls `router.replace` to `/login?reason=expired`.
4. With the cache empty, `src/lib/api/persist-queries.ts:persistQueries` also deletes the lists saved on the device.
5. After sign-in the gate sends the person through company and branch again (the new session has none) and then to `/petty-cash`.

**State:** the half-written claim (draft) and claims waiting to upload stay on the device for the same person. Filters and theme stay too.

**Edge cases:**

- The session is renewed quietly while it is in use: with less than 24 h left, the BFF calls Giddh's renew endpoint ([D3](decisions.md)). The person sees nothing.
- The browser has already dropped the cookie (it expires with the Giddh session): the next page load is redirected by `proxy` to plain `/login`, with no reason.
- A claim in the outbox that hits a 401 goes back to `waiting` and is sent after the next sign-in.

> [!TODO]
> `/login?reason=expired` is written but never read: `LoginPage` shows no notice, and
> `messages.auth.sessionExpired` is unused (searched `src/` for `LOGIN_REASON` and
> `sessionExpired`). `src/constants/routes.ts` says the reason is "shown as a one-line notice".
> Either build the notice or drop the param. Needs a human decision.

## Journey: Choose company and branch

**Trigger:** the gate finds no company (first stop after sign-in), or the person taps "Switch company" or "Switch branch" in the menu or on the claims list. · **Outcome:** the session cookie names a company, and a branch when the company has more than one.

1. `/companies` renders `src/features/companies/components/company-picker.tsx:CompanyPicker`. It loads `GET /api/companies` and shows `src/components/shared/selection-list.tsx:SelectionList`. Companies are listed A to Z with a building icon (`src/features/companies/schema.ts:sortByName`, applied in `useCompanies`), here and in the side menu; branches keep the order Giddh sends. From 6 rows up there is a search box; its text is the `q` query param.
2. A tap calls `PUT /api/companies/selected` with `{ uniqueName }`. The server accepts it only if it is in the user's own list, writes it into the cookie and clears the branch ([D12](decisions.md)).
3. `src/features/companies/hooks.ts:useSelectCompany` puts the answer into the `session` query and pushes `/branches` when `needsBranch` is true (`branchCount > 1`), else `/petty-cash`.
4. `/branches` renders `src/features/companies/components/branch-picker.tsx:BranchPicker`: `GET /api/branches`, tap, `PUT /api/branches/selected`, then `/petty-cash`.

**State:** company and branch live in the session cookie; the browser holds a copy in the `session` query. Company calls to Giddh carry the branch from then on ([D4](decisions.md)).

**Edge cases:**

- No companies or no branches: an empty state tells the person to ask their Giddh admin.
- `/branches` with no company selected redirects to `/companies`.
- The save fails: a toast shows the message and the list stays as it was.
- Offline: saved lists are shown, but choosing needs a connection. The `PUT` waits and the list stays disabled until the connection is back (inferred: `useSelect` keeps TanStack's default network mode, which pauses a mutation while offline; only `useCreateClaim` sets `networkMode: "always"`).
- A one-branch company skips step 4; the branch is then the empty string in every call and storage key.

## Journey: View claims

**Trigger:** `/petty-cash` (also where `/` redirects and where the installed app starts). · **Outcome:** the person sees their claims for a period, filtered by status.

1. `src/features/claims/components/claims-screen.tsx:ClaimsScreen` waits for the gate, then shows the spending card and the list, keyed by company and branch. The company and branch are named in the side menu ([05-navigation.md](05-navigation.md)).
2. `src/features/claims/filters.ts:useClaimsFilters` picks the filters: the address first, then what this person last used for this company and branch, then the default (this month, all statuses).
3. `src/features/claims/hooks.ts:usePeriod` turns the period into two dates. "This financial year to date" first loads `GET /api/financial-years`. "Custom dates" needs both dates, start on or before end.
4. `src/features/claims/hooks.ts:useClaims` calls `GET /api/claims` with `company`, `branch`, `from`, `to` and `page=1`. A page is 50 claims (`APP_CONFIG.claimsPageSize`).
5. Tapping a status filters the claims already loaded, in the browser. No API call ([D12](decisions.md), as the mobile app does). Each status shows its count once the whole period is loaded.
   Search and sorting work the same way (`src/features/claims/refine.ts`). Giddh can't search or sort this list, so using either loads the remaining pages of the period first ([D21](decisions.md)).
6. "Load more" fetches the next page while `page < totalPages`. Rows are de-duplicated by `uniqueName`, because pages can overlap after a new claim.
7. The spending chart is built from the loaded claims and says so when more can be loaded. The refresh button re-reads the session and the claims.
8. **Download** loads the rest of the period, then saves the claims shown, in the order shown, as a CSV file on the device (`src/features/claims/export.ts:claimsToCsv`). If a page fails to load, nothing is saved and a toast says so.
9. **Since your last visit** lists claims whose status changed since this device last showed them (`src/features/claims/updates.ts:useUpdates`). Giddh sends no notification for claims, so the app compares with what it stored. "Mark as seen" clears the notice.

**State:** filters go to the address (non-default values only) and to `STORAGE_KEYS.claimsFilters`. Loaded lists sit in the query cache and are saved to the device for offline use. Claims are always refetched when the list is opened again or the tab gets focus (`APP_CONFIG.claimsStaleMs` is 0, [D14](decisions.md)).

**Edge cases:**

- No claims for the period and status: "No requests here". A search that finds nothing says "No request matches". If more pages exist, the hint says to load more to keep looking.
- The company has no financial year for today, or the custom range is wrong: an inline message, no retry button.
- Another tab switched company: the server answers 409 and the list shows "The company was changed in another tab" with "Try again", which re-reads the session.
- Offline with a saved list: the list plus "These are the claims saved on this device"; refresh is disabled. Offline with nothing saved: "Nothing is saved on this device yet".
- A later page fails: the rows already shown stay, with the error and a retry under them.
- A status or type the app does not know is shown without a badge or label (Q17 in [discovery.md](discovery.md)).

## Journey: Open claim details

**Trigger:** tapping a row; `src/features/claims/components/claim-row.tsx:ClaimRow` links to `/petty-cash/claim?id=<uniqueName>`. · **Outcome:** a read-only view of one claim and its receipts.

1. `src/features/claims/components/claim-details.tsx:ClaimDetailsScreen` reads `id` from the address and waits for the gate.
2. `src/features/claims/create-hooks.ts:useCachedClaim` looks the claim up in the claims lists already loaded for this company and branch. The claim must be in one of them.
   `useClaimRecord` also asks `GET /api/claims/{claim}` for its lines and who changed it last. Giddh documents that call for admins (Q8), so the route answers `null` when Giddh refuses, and the screen then uses only what the list says ([D21](decisions.md)).
3. The screen shows the claim's progress (sent, approver, Giddh books), the rejection reason, a short history, then transaction id (with copy), amount, type, date, account, created by and description.
4. `src/features/claims/components/receipt-gallery.tsx:ReceiptGallery` shows thumbnails from `GET /api/companies/{company}/images/{file}`. A tap opens a viewer with previous and next.
5. What can be done from here is in one bar under the page title, `src/features/claims/components/claim-actions.tsx:ClaimActions`. It stays below the app header while the details scroll: **Correct and send again** on a rejected claim, **Raise again** on any other, and **Copy a reminder** (a text to send to the approver) on a waiting one. Comments and Withdraw are shown switched off, marked "Coming soon".

**Edge cases:**

- Reload or a shared link: works when a list holding the claim is saved on this device. Otherwise the screen says "Open this request from the list" with a "Back to requests" button (Q8 in [discovery.md](discovery.md)).
- An approved claim shows no receipts, because Giddh no longer returns them ([D14](decisions.md)).
- A receipt that cannot load shows "This receipt can't be shown" in place of the picture.
- A receipt that was opened before can be seen offline (kept by the service worker).
- There is no edit or delete, as in the mobile app.

## Journey: Create a claim with receipt photos

**Trigger:** "Expense or income" in the side menu, or the installed app's "New expense" / "New income" shortcut. · **Outcome:** Giddh has the claim, waiting for approval, and the list shows it.

1. The side menu opens the form directly: the type that has a draft, else expense (`src/features/claims/draft.ts:useClaimToOpen`). A switch at the top of the form changes between expense and income. `/petty-cash/new` shows the same choices as tiles (`src/features/claims/components/raise-tiles.tsx:RaiseScreen`), but no link in the app leads to it today.
2. `/petty-cash/new/expense` or `/petty-cash/new/income` renders `src/features/claims/components/new-claim-form.tsx:NewClaimScreen`. After the gate it loads `GET /api/payment-modes`, then shows the form.
3. The person sets the mode of payment (the one used last is preselected) and the date (today by default). The description is behind "Add a note (optional)".
4. "Add expense accounts" opens `src/features/claims/components/account-picker.tsx:AccountPicker`: `GET /api/accounts` with `type`, search in the browser, tick one or more, then an amount for each.
5. Receipt photos, handled by `src/features/claims/create-hooks.ts:useReceipts`:
   - **Choose photos** opens a file picker for JPEG, PNG or WebP, several at once.
   - **Take photo** opens the device camera on a phone or tablet (a file field with `capture="environment"`). On a computer it opens `src/features/claims/components/camera-dialog.tsx:CameraDialog`, an in-app camera that is on only while the dialog is open.
   - Each photo is checked: at most 5 per claim, an accepted type, and 2 MB. One over 2 MB is first scaled down by `src/lib/files/shrink-image.ts:shrinkImage` (longest side 2000 px, JPEG) and refused only if it is still too large ([D13](decisions.md)).
   - It uploads at once with `POST /api/receipts` (multipart field `file`) and gets back a `uniqueName`. The server checks the size and the first bytes again.
6. While the form is filled in, `src/features/claims/components/similar-notice.tsx:SimilarNotice` warns when a claim of the same type and total was already sent within 7 days of the date (`APP_CONFIG.similarClaimDays`). It never blocks.
7. **Send for approval** validates (a date, a mode of payment, at least one account, every amount above zero), then calls `POST /api/claims`.
8. On 204: the draft is dropped, a toast says it was sent and waits for approval, the claims queries are invalidated and the app opens `/petty-cash`.

**State:** every change is written to a draft (see "Restore a half-written claim"). The mode of payment is remembered in `STORAGE_KEYS.lastPaymentMode`.

**Edge cases:**

- Field problems appear under the field. Saving while a photo is still uploading shows "Wait for the photos to finish uploading".
- The company has no cash or bank account: a message, no form, no retry.
- Giddh refuses the claim: a toast shows Giddh's own text and the form stays filled.
- The create call is never retried by the browser, because a retry could make the claim twice ([D13](decisions.md)). The server's one exception is in [12-api-guidelines.md](12-api-guidelines.md).
- A wrong type, too large or sixth photo is refused with a toast naming the file. A failed upload removes the thumbnail and shows the reason.
- Removing a photo does not delete it in Giddh; no delete call is in scope ([D13](decisions.md)).
- Cancel asks "Discard this claim?" when anything was entered.
- A URL with any other type than `expense` or `income` gets Next's not-found page.
- `?correct=<id>` starts the form from a rejected claim and `?copy=<id>` from an earlier one. Accounts and amounts are filled in only when Giddh gives the claim's lines; otherwise they are typed again. Photos are always attached again. A correction is a **new** claim: nothing in Giddh links it to the rejected one.

## Journey: Write a claim offline and upload it later

**Trigger:** Save is pressed with no connection, or with a photo still waiting for one. · **Outcome:** the claim waits on the device and reaches Giddh later, once and only once by itself.

1. The form opens offline only if its page shell and the payment modes were saved on an earlier online visit. The account picker needs its list saved too; otherwise it says the list is not on this device yet.
2. A photo picked offline is held in memory with a "Waiting" badge. If the connection returns while the form is open, it uploads by itself.
3. Save calls `keepOnDevice`, which adds the claim, its photos, the owner, company and branch to the outbox (`src/features/claims/outbox.ts:outbox`, IndexedDB) in state `waiting`.
4. `src/lib/flash.ts:flashSuccess` shows "Saved on this device", the draft is dropped and the app opens `/petty-cash`.
5. `src/features/claims/components/outbox-list.tsx:OutboxList` shows a "Waiting to upload" block above the real list. Waiting claims are never mixed into the real claims.
6. A sync starts when the app opens, when the connection returns, when the company or branch changes (`src/features/claims/use-outbox-sync.ts:OutboxAutoSync`), or on "Upload now".
7. `src/features/claims/outbox.ts:syncOutbox` runs one at a time. It takes this person's `waiting` claims for the selected company and branch, oldest first. For each: mark `sending`, upload the photos that are still only on the device (`POST /api/receipts`, each one recorded as it finishes), then `POST /api/claims`, then remove it from the outbox.
8. A toast says how many were uploaded and the claims queries are invalidated.

```mermaid
stateDiagram-v2
  [*] --> waiting: Save without a connection
  waiting --> sending: sync starts
  sending --> [*]: Giddh took it
  sending --> waiting: offline, 401 or 409
  sending --> failed: server refused it
  sending --> unconfirmed: connection lost while creating
  failed --> waiting: Send again
  unconfirmed --> waiting: Send again
```

| State (`OUTBOX_STATE`) | Shown as                                           | How a claim gets there                                                                                                                                                                                                                                  | Sent by itself? | What the person can do                           |
| ---------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------ |
| `waiting`              | Waiting for internet                               | Saved offline. A photo upload lost the connection. The app was closed mid-send before every photo was up (`recover`). The create call failed while the browser was offline. The session ended (401) or another company is selected (409). "Send again". | Yes             | Upload now, Remove                               |
| `sending`              | Uploading…                                         | A sync picked it up.                                                                                                                                                                                                                                    | n/a             | Wait (Remove is disabled)                        |
| `failed`               | Could not upload, plus the server's reason         | The server refused a photo or the claim.                                                                                                                                                                                                                | No              | Send again, Remove                               |
| `unconfirmed`          | Not confirmed, plus a hint to check the list first | The create call lost the connection while the browser still reported online. Or the app was closed mid-send with every photo already uploaded (`recover`).                                                                                              | No              | Check the claims list, then Send again or Remove |

> [!WARNING]
> **Never sent twice by itself.** Only `waiting` claims are picked up by a sync. If the
> connection drops during the create call we cannot know whether Giddh got the claim (no
> idempotency key is known, [D15](decisions.md)), so it becomes `unconfirmed` and waits for
> the person. Do not add an automatic retry for `unconfirmed` or `failed`. A photo upload
> is safe to repeat and is retried.

**Edge cases:**

- After a `failed` claim the line moves on to the next one. After a claim goes back to `waiting` or becomes `unconfirmed`, the line stops until the next sync.
- Waiting claims of another company or branch are sent only after that one is selected; the server refuses a claim for any other.
- The device cannot store the claim (IndexedDB missing or full): a toast says to connect and try again; the form stays.
- "Remove" asks first, then deletes the claim from the device. Log-out warns how many claims were never uploaded and deletes them.

## Journey: Restore a half-written claim

**Trigger:** the person opens a new-claim form for which a draft exists (same person, company, branch and claim type; a correction or a copy has a draft of its own). · **Outcome:** the form is filled as they left it.

1. While typing, every change is saved by `src/features/claims/draft.ts:claimDraft` under `STORAGE_KEYS.claimDraft` (localStorage), but only once there is a description, an account or a photo.
2. A draft holds the date, mode of payment, description, accounts with amounts, and photos already uploaded (name and `uniqueName`). A photo still waiting for a connection is not kept.
3. On opening, the form reads the draft (checked with Zod), fills the fields and shows the photos through the image route.
4. A notice says "We brought back the claim you had started" with **Start over**, which asks first, drops the draft and shows an empty form.

**State:** the draft is dropped when the claim is saved, kept in the outbox, or discarded. It is also deleted at log-out and when a different person signs in. It survives a reload, a closed tab and an ended session.

**Edge cases:**

- The saved mode of payment no longer exists in the company: the field comes back empty.
- A stored value that does not match the schema is ignored, so an old draft cannot break the form.
- Next keeps a page mounted but hidden after you leave it. `NewClaimScreen` swaps in a new empty form once a saved or discarded claim's page is hidden, so that claim never comes back ([D13](decisions.md)).

## Journey: Install the app

**Trigger:** the "Install app" button (`src/components/shared/install-button.tsx:InstallButton`) in the header and under the sign-in form. · **Outcome:** the app is on the home screen and opens at `/petty-cash` in its own window.

1. `src/lib/pwa/install.ts:useInstall` decides: `ready` when the browser fired `beforeinstallprompt`, `manual` on an iPhone or iPad (they have no prompt), `hidden` when already installed, opened as an installed app, or the browser cannot install.
2. `ready`: a tap opens the browser's own prompt. If accepted, a toast says "App installed" and the button goes away.
3. `manual`: a tap opens a dialog with the Share, then "Add to Home Screen" steps.
4. `src/app/manifest.ts` gives the installed app its name, colours, start page and the "New expense" and "New income" shortcuts.
5. Once signed in and online, `src/lib/pwa/save-pages.ts:savePagesForOffline` fetches every page in `OFFLINE_PAGES`, so the service worker keeps them for offline use.

**Edge cases:**

- A prompt can be used once. If the person dismisses it, the button hides until the browser offers again.
- The service worker is registered only in production builds, so offline use cannot be tried with the dev server ([D7](decisions.md)).
- A new version never reloads the page by itself: `src/components/providers/update-prompt.tsx:UpdatePrompt` shows "A new version is ready" with "Update now", so a half-filled form is not lost.
- Not tested on a real iPhone ([D15](decisions.md)).

## Journey: Switch theme

**Trigger:** Menu, then Theme. · **Outcome:** the app is light, dark or follows the device, and stays so on the next visit.

1. `src/features/companies/components/app-menu.tsx:AppMenu` shows `src/features/preferences/components/theme-picker.tsx:ThemePicker`: System, Light, Dark. Arrow keys choose as they move.
2. The choice is written to `STORAGE_KEYS.theme` in localStorage. No API call.
3. `src/features/preferences/theme.ts:useApplyTheme` sets the `dark` class and `color-scheme` on `<html>` and the browser bar colour.
4. On the next load `src/features/preferences/theme-script.ts:THEME_INIT_SCRIPT` runs before the first paint, so there is no flash of the wrong theme.

**Edge cases:** "System" follows the device setting live. Other open tabs follow at once. The theme describes the device, so log-out keeps it. If storage is blocked, the choice is not remembered. Tokens and dark colours: [10-design-system.md](10-design-system.md).

## Journey: Log out

**Trigger:** Menu, then "Log out", then confirm (`src/features/auth/components/logout-button.tsx:LogoutButton`). · **Outcome:** the session is ended and nothing of this person is left on the device.

1. The confirm dialog warns when claims are still waiting to upload: logging out deletes them.
2. `POST /api/auth/logout`: the BFF asks Giddh to destroy the session and clears both cookies even if Giddh fails.
3. `src/features/auth/forget-user.ts:forgetUser` removes what the person left on the device.
4. `router.replace` to `/login`, then `router.refresh`.

| Deleted                                                                                                 | Kept                                                                                 |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The Giddh session and the `pc_session` and `pc_2fa` cookies                                             | The theme (`STORAGE_KEYS.theme`): it describes the device                            |
| The query cache in memory                                                                               | Page shells kept by the service worker (`SW_CACHE.pages`): they hold no private data |
| The lists saved for offline use (IndexedDB store `OFFLINE_DB.cache`)                                    |                                                                                      |
| Claims waiting to upload, with their photos (IndexedDB store `OFFLINE_DB.outbox`)                       |                                                                                      |
| Everything under `USER_KEY_PREFIX` in localStorage: owner, claims filters, last mode of payment, drafts |                                                                                      |
| Receipt photos kept by the service worker (`SW_CACHE.receipts`)                                         |                                                                                      |

> [!WARNING]
> Logging out **offline** deletes the device data, but the `logout` call cannot reach the
> server and its failure is swallowed. The httpOnly cookie can only be cleared by the
> server, so it stays, and the Giddh session lives until it expires. Reconnecting and
> opening the app then finds a valid session. Observed in `LogoutButton`; no decision
> covers it. A person on a shared device should log out while online.
