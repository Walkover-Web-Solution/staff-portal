---
covers:
  - "src/lib/api/**"
  - "src/types/api.ts"
  - "src/components/shared/query-gate.tsx"
  - "src/components/shared/*-state.tsx"
  - "src/components/providers/session-ended-listener.tsx"
  - "src/lib/flash.ts"
  - "src/features/claims/outbox.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# 18 Error Handling

How a failure travels from Giddh to the screen, and what the person sees. The error body,
the list of error codes with their statuses, and the retry table live in
[12-api-guidelines.md](12-api-guidelines.md#response-shape); this doc does not repeat them.

## Principle: Fail Soft

- **One error type.** Server and browser both throw and catch `src/lib/api/errors.ts:AppError` (`code`, `message`, `status`). Its `message` is always safe to show: our own text from `src/messages/en.ts`, or Giddh's text for a 4xx, as the mobile app shows it. Giddh's 5xx details are hidden.
- **Saved data beats an error.** If a list was loaded before, it stays on screen when a refresh fails or the device is offline.
- **Offline is a state, not an error.** Reading shows saved data; writing a claim goes to the outbox. Do not show `ErrorState` for "no connection".
- **One bad row never hides a list.** `src/features/claims/schema.ts:parseClaimsPage` leaves out a claim row it cannot read and logs its field paths ([D14](decisions.md)).
- **Nothing that creates is sent twice by the app.** See "Create-claim errors" below.

```mermaid
flowchart LR
  G["Giddh"] -- "status + envelope" --> GC["giddhRequest"]
  GC -- "throws AppError" --> WS["withSession"]
  WS -- "JSON error body + status" --> AC["apiClient"]
  AC -- "throws AppError" --> Q["TanStack query or mutation"]
  Q --> UI["QueryGate, ErrorState, toast"]
  AC -- "unauthorized" --> SE["SessionEndedListener"]
```

## API Layer

### Where each error is made

| Step                   | Code                                                                      | What it does on failure                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Call Giddh             | `src/lib/api/giddh-client.ts:giddhRequest`                                | Giddh unreachable: `network`, 503. Any answer that is not OK, or whose envelope `status` is not `success`: `src/lib/api/errors.ts:fromGiddhResponse`.                                  |
| Map Giddh's answer     | `fromGiddhResponse`                                                       | 401 or `SESSION_EXPIRED_OR_INVALID` on a signed-in call: `unauthorized`. 500 and up: `server`, details hidden. 404: `not_found`. Anything else: `validation` with Giddh's own message. |
| Check our input        | `src/lib/api/route-handler.ts:parseJsonBody`, or `safeParse` on the query | `validation`, 400, generic message.                                                                                                                                                    |
| Check Giddh's output   | Zod `parse` in the feature's schema file                                  | A `ZodError`, which is not an `AppError`: logged, then answered as `unknown`, 500.                                                                                                     |
| Build an error by hand | `src/lib/api/errors.ts:appError`                                          | Takes a code from `APP_ERROR_CODE`, an optional message and a status from `HTTP_STATUS`.                                                                                               |

A sign-in call has no session yet, so Giddh's 401 there stays a `validation` error with
Giddh's message ("Invalid access token provided."). It is a failed sign-in, not an ended session.

Known gap: an HTTP 200 from Giddh that is not a success envelope ends up as an error body
with status 200, which the browser reads as data. See the warning in
[12-api-guidelines.md](12-api-guidelines.md#response-shape).

### The BFF wrapper

Every signed-in route is wrapped in `src/lib/api/route-handler.ts:withSession`. In order:

1. Read the session cookie. Missing, unreadable, or past `expiresAt`: throw `unauthorized`, 401.
2. Renew the session when it is close to expiry ([D3](decisions.md)). A failed renewal is **not** an error: the current session is kept and still works until it expires.
3. Run the handler with `{ request, session, params, timezoneOffset }`.
4. Catch anything thrown. `unstable_rethrow` first passes Next's own signals on untouched. Everything else goes to `src/lib/api/route-handler.ts:errorResponse`.

`errorResponse` does three things: logs the error if it is not an `AppError`, clears both
cookies if the code is `unauthorized`, and answers with the error body and the error's status.
The three sign-in routes call `errorResponse` themselves, because they have no session to check.
`POST /api/auth/logout` never fails: it ignores a Giddh failure and always clears the cookies.

To add a failure case, throw `appError(...)` inside the handler. Never build an error
response by hand, and never catch an error just to return empty data.

### Logging rules

`src/lib/api/log.ts:logServerError` is the only log call, and it writes to the server console.

| Error                                                   | What is logged                                                                | Example line                                                               |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| An `AppError`                                           | Nothing. It is an expected outcome (bad input, Giddh refused, session ended). | none                                                                       |
| A `ZodError` (Giddh answered in a shape we do not know) | Scope, then up to 10 `path: code` pairs. Never the values.                    | `[GET /api/claims] unexpected data shape: results.0.entries: invalid_type` |
| Anything else                                           | Scope, error name and message.                                                | `[POST /api/claims] TypeError: ...`                                        |

- The scope is `METHOD path` for wrapped routes, `api` for the sign-in routes, and `claims list row` for a skipped claim row.
- Never log a token, a session id, a request body or a person's data. What may and may not appear in a log is in [13-security.md](13-security.md#logging).

> [!TODO]
> No error-tracking or log-shipping service is in `package.json`, and no alerting is
> configured in the repo. Where the server console output goes on the host, and who watches
> it, is not determinable from the repository. Needs a human.

### In the browser

`src/lib/api/http-client.ts:apiClient` turns every failed call into an `AppError`:

- `fetch` itself failed: `network` with status 0 (our own server was not reached). An aborted request is passed on as it is, so a cancelled query is not an error.
- Not OK with our error body: an `AppError` with that code, message and status.
- Not OK with any other body: `unknown`.
- Code `unauthorized`: it also fires the session-ended event (next section).

`src/lib/api/query-client.ts:createQueryClient` then decides about retries: queries retry
up to 2 times unless the code is `unauthorized`, `validation` or `not_found`; mutations
never retry. While the device is offline a query pauses; it does not fail.

## Session ended (401)

```mermaid
sequenceDiagram
  participant S as Screen
  participant C as apiClient
  participant B as BFF withSession
  participant L as SessionEndedListener
  S->>C: any /api call
  C->>B: fetch
  B-->>C: 401, code unauthorized, cookies cleared
  C->>L: window event pc:session-ended
  C-->>S: throws AppError
  L->>L: queryClient.clear()
  L->>S: router.replace to /login?reason=expired
```

- The event name is `SESSION_ENDED_EVENT` in `src/lib/api/http-client.ts`. The listener is `src/components/providers/session-ended-listener.tsx:SessionEndedListener`, mounted once in `AppProviders`, so no screen handles a 401 itself.
- The BFF answers `unauthorized` when the cookie is missing, unreadable or expired, when Giddh says the session ended, and when verify or resend is called after the two-factor cookie has gone.
- Clearing the query cache also removes the lists saved on the device (`src/lib/api/persist-queries.ts:persistQueries` saves nothing when the cache is empty).
- A half-written claim and claims waiting to upload stay for the same person. The outbox treats a 401 as "not now": the claim goes back to `waiting`.
- The screen that made the call still gets the error, so "Your session ended" may show for a moment before the redirect.

> [!TODO]
> The sign-in page does not read `reason=expired`, so it shows no notice after the
> redirect. `messages.auth.sessionExpired` exists and is unused. See
> [05-navigation.md](05-navigation.md#deep-link-conventions). Needs a human decision.

## Another tab switched company (409)

The server rule is in [12-api-guidelines.md](12-api-guidelines.md#company-and-branch-scope). On the screen side:

- The error arrives as code `validation` with status 409 and the message "The company was changed in another tab. Try again to load it." There is no separate code, so code that must tell it apart checks `status === HTTP_STATUS.conflict`, as `isNotNow` in `src/features/claims/outbox.ts` does.
- It is not retried by TanStack, because `validation` is on the no-retry list.
- **Claims list:** `ErrorState` with "Try again". That button runs `refresh` in `src/features/claims/components/claims-screen.tsx`, which invalidates the `session` query first, so `WorkspaceGate` re-renders the list for the company that is selected now.
- **New-claim form:** saving a claim or uploading a photo shows the message as a toast and the form stays. Loading the payment modes or accounts shows it in `ErrorState`.
- **Outbox:** the claim stays `waiting` until its company and branch are selected again.

## UI Layer

### `QueryGate` and the offline states

`src/components/shared/query-gate.tsx:QueryGate` wraps a TanStack query result and picks one state, in this order:

1. The query has data: render the children. This holds even when the last refetch failed.
2. Never loaded and paused for lack of a connection (`isWaitingForNetwork`): "Nothing is saved on this device yet".
3. Failed: `ErrorState` with the error's message and "Try again" (`query.refetch`).
4. Otherwise: `LoadingState`.

Related pieces:

| Piece                                                                | What it handles                                                                                                                                                                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/features/companies/components/workspace-gate.tsx:WorkspaceGate` | The same states for the session. It shows `LoadingState` until the page has hydrated and the saved data has been read (`src/lib/api/use-queries-restored.ts:useQueriesRestored`), so "nothing saved" is never shown too early. |
| `src/features/claims/components/claims-list.tsx:ClaimsList`          | Its own layout, because the list loads page by page. When a later page fails, the rows stay, the error sits under them, and "Load more" is hidden until the retry works.                                                       |
| `src/features/claims/components/account-picker.tsx:AccountPicker`    | Uses `isWaitingForNetwork` inside its dialog, with its own hint for an offline list.                                                                                                                                           |
| `src/components/shared/offline-banner.tsx:OfflineBanner`             | One line across the top of every page while the browser reports no connection.                                                                                                                                                 |
| Saved-copy notice on the claims list                                 | "These are the claims saved on this device". Refresh, "Upload now" and "Send again" are disabled while offline.                                                                                                                |
| `src/app/offline/page.tsx:OfflinePage`                               | The service worker's fallback when a page was never saved. "Try again" reloads.                                                                                                                                                |

Saved lists older than 7 days (`APP_CONFIG.offline.cacheMaxAgeMs`) are ignored, so an old device shows "nothing saved" rather than stale claims.

### Toast, inline, or flash

| Failure or result                                                                           | Shown as                                                                                           | Why                                                   |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| A list or screen could not load                                                             | Inline `ErrorState` (`role="alert"`) with "Try again"                                              | The message must stay until it is fixed.              |
| A form field is wrong                                                                       | `src/components/shared/field-error.tsx:FieldError` under the field, linked with `aria-describedby` | The person must see which field.                      |
| An action failed (choose company, sign in, resend code, upload a photo, save a claim, copy) | `toast.error(error.message)`                                                                       | The screen stays usable; the person tries again.      |
| An action worked                                                                            | `toast.success(...)`                                                                               | Short confirmation.                                   |
| An action worked and the app then moves to another page                                     | `src/lib/flash.ts:flashSuccess`                                                                    | See below.                                            |
| A waiting claim is stuck (`failed`, `unconfirmed`)                                          | Inline in its outbox row, with the server's reason                                                 | It needs a decision, so it must not disappear.        |
| Camera, sign-in widget or a receipt image cannot load                                       | Inline text in place of the control or picture                                                     | There is nothing to retry from a toast.               |
| A new app version is waiting                                                                | A toast that stays, with "Update now"                                                              | Never reload a half-filled form ([D7](decisions.md)). |

- Toasts are sonner, set up once in `src/components/providers/app-providers.tsx:AppProviders` (top centre, with a close button). Show `error.message`; do not write new error text in a component.
- **`flashSuccess`** shows the toast and also keeps the message in `sessionStorage` for 4 seconds. `src/lib/flash.ts:showFlash` runs once when the app starts (from `OfflineProvider`) and shows a message left by the page before. Why: without a connection, moving to another screen is a full page load, and a normal toast would be gone before anyone read it. Use it for a success message that is followed by navigation and can happen offline. Today that is "Saved on this device". It is for success only.

### Create-claim errors

The server side of "never retried" is in [12-api-guidelines.md](12-api-guidelines.md#creates-are-never-retried). What the form (`src/features/claims/components/new-claim-form.tsx:NewClaimScreen`) does with each outcome:

| Outcome of Save                                                                      | What the person sees                                                             | Draft   |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ------- |
| A field is invalid                                                                   | Messages under the fields. No call is made.                                      | kept    |
| A photo is still uploading                                                           | Toast "Wait for the photos to finish uploading". No call.                        | kept    |
| Offline, or a photo is waiting for a connection                                      | Not an error: the claim goes to the outbox.                                      | dropped |
| Giddh refuses the claim (4xx)                                                        | Toast with Giddh's own text. The form stays filled.                              | kept    |
| 409, another company is selected                                                     | Toast with the company-changed message.                                          | kept    |
| 401                                                                                  | The session-ended path. The draft is there after signing in again.               | kept    |
| Network error and the browser is offline                                             | The claim goes to the outbox.                                                    | dropped |
| Network error and the browser is online (also when our server could not reach Giddh) | Toast "Can't reach the server". The form stays. Nothing is sent again by itself. | kept    |
| The device cannot store the claim                                                    | Toast "This device could not save the claim". The form stays.                    | kept    |

> [!WARNING]
> After a network error while online, the app cannot know whether Giddh got the claim.
> In the outbox this case becomes `unconfirmed` and the person is told to check the list
> first. In the online form there is only the toast, and pressing Save again sends a second
> create call. Do not add an automatic retry here. The Save button is disabled while a save
> is pending and after it succeeded, which stops a double tap.

Receipt photos fail on their own, before Save: a wrong type, a file still over 2 MB after
shrinking, or a sixth photo is refused in the browser with a toast naming the file. The
server repeats the checks (400, 413, 415). A failed upload removes the thumbnail and shows
the reason; a lost connection leaves the photo waiting instead.

### What is not there

> [!TODO]
> `src/app/` has no `error`, `global-error`, `not-found` or `loading` file, so a render
> error in a component and an unknown URL both get Next's default screens, with no way back
> into the app. The only `notFound()` call is for a claim type other than expense or
> income. Whether to add branded error and not-found pages needs a human decision.

Storage failures are swallowed on purpose: `src/lib/storage/local-store.ts:readStored`
returns `null` for a value that is missing or fails its schema, and a failed IndexedDB read
means "nothing saved". The app then behaves as on a fresh device.

## States to Design For

Every screen that loads data handles all of these with the shared components. The rule is in [docs/AGENTS.md](AGENTS.md); the components are described in [10-design-system.md](10-design-system.md).

| State                      | UI                                                                                                                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading                    | `src/components/shared/loading-state.tsx:LoadingState`: skeleton rows with a spoken "Loading…". Also shown before hydration and until saved data has been read.                                 |
| Empty                      | `src/components/shared/empty-state.tsx:EmptyState`: a title, one hint that says what to do next, and an optional action. A search with no match has its own text.                               |
| Error                      | `src/components/shared/error-state.tsx:ErrorState`: the error's message and "Try again" when a retry can help. No retry button for a fixed condition (no payment accounts, a wrong date range). |
| Offline, data saved        | The saved data, the offline banner, and a notice that it is a saved copy. Actions that need the server are disabled or go to the outbox.                                                        |
| Offline, nothing saved     | `EmptyState` "Nothing is saved on this device yet", through `QueryGate` or `isWaitingForNetwork`.                                                                                               |
| Partial (one backend down) | A later claims page fails: earlier rows stay, with the error under them. One unreadable row is skipped. One receipt image fails: text in its place. A refresh fails: the saved list stays.      |
| Not found                  | No custom page. A claim id that is in no loaded list shows `EmptyState` "Open this claim from the list" with "Back to claims". An unknown claim type gets Next's default not-found page.        |
