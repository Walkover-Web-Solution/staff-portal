---
covers:
  - "src/app/api/**"
  - "src/lib/api/**"
  - "src/features/*/api.ts"
  - "src/features/*/server.ts"
  - "src/features/*/schema.ts"
  - "src/features/claims/create-schema.ts"
  - "src/constants/routes.ts"
  - "src/types/api.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# 12 API Guidelines

Our own API is a BFF (backend for frontend): the routes under `src/app/api/`. The browser
calls only these. They call the Giddh test API on the server. What Giddh itself does is in
[current-infrastructure/giddh-api.md](current-infrastructure/giddh-api.md).

## Layer Rules

```mermaid
flowchart LR
  C[Component or page] --> H[Feature hook]
  H --> S[Feature api.ts]
  S --> A[apiClient]
  A -->|/api/*| R[route.ts in withSession]
  R --> F[Feature server.ts]
  F --> G[giddhRequest]
  G --> X[Giddh test API]
```

| Layer                | Where                                                                                     | Rule                                                                                                                        | Why                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Pages and components | `src/app/**/page.tsx`, `src/components/`, `src/features/*/components/`                    | Never call `fetch`. Use a feature hook.                                                                                     | One client means one place for errors and session end. ESLint blocks `fetch` here ([D8](decisions.md)). |
| Feature service      | `src/features/auth/api.ts`, `src/features/companies/api.ts`, `src/features/claims/api.ts` | The only code that knows a BFF URL. URLs come from `src/constants/routes.ts:API_ROUTES`.                                    | A path change is a one-line edit.                                                                       |
| Browser client       | `src/lib/api/http-client.ts:apiClient` (exported from `src/lib/api/index.ts`)             | The only `fetch` to `/api`. Sends `x-timezone-offset`, reads our error body, fires `SESSION_ENDED_EVENT` on `unauthorized`. | Giddh needs the user's timezone; the app shell needs one signal to go to sign-in.                       |
| Route handler        | `src/app/api/**/route.ts`                                                                 | Thin. Wrapped in `src/lib/api/route-handler.ts:withSession`. Parses input with Zod, calls a server function, returns JSON.  | `withSession` checks the cookie, renews the session ([D3](decisions.md)) and maps every error.          |
| Server function      | `src/features/claims/server.ts`, `src/features/companies/server.ts`                       | Starts with `import "server-only"`. Holds the Giddh call and the checks.                                                    | Keeps the session id and the Giddh host out of client bundles.                                          |
| Giddh client         | `src/lib/api/giddh-client.ts:giddhRequest`                                                | The only code that talks to Giddh. Paths come from `src/constants/giddh-api.ts:GIDDH_API`.                                  | Adds the session header, `lang`, timezone and branch ([D4](decisions.md)) in one place.                 |

The browser never calls Giddh directly. Giddh refuses an origin it does not know
([D16](decisions.md)), and the session id must not reach the browser.

## Route Conventions

- Plain nouns in kebab-case under `/api`. No version prefix.
- `GET` reads. `POST` creates, uploads, or does a sign-in step. `PUT` on `/selected` sets the selected company or branch. No route uses `DELETE`.
- The company is **not** in the path. It comes from the session cookie. The one exception is the receipt image route, because an `<img>` address has to name the file.
- Filters and scope go in the query string for `GET`, in the JSON body for `POST /api/claims`.
- Today every route file exports only the HTTP methods it serves (`GET`, `POST` or `PUT`). None exports a segment option.

### Every route

Auth: **session** = wrapped in `withSession`. **2FA cookie** = needs the sealed pending two-factor cookie. **none** = open.
Scope: see [Company and branch scope](#company-and-branch-scope).

| Route                                        | Handler                                                  | Auth                                                        | Request checked by                                                                                                     | Answer                                                                                                                            | Giddh call                                                  |
| -------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `POST /api/auth/otp-login`                   | `src/app/api/auth/otp-login/route.ts`                    | none                                                        | local `requestSchema` (the MSG91 token)                                                                                | `OtpLoginResult`; Giddh's answer is read by `src/lib/auth/login-response.ts:parseLoginBody`                                       | `POST /v2/auth-login`                                       |
| `POST /api/auth/google-login`                | `src/app/api/auth/google-login/route.ts`                 | none                                                        | local `requestSchema` (the Google token)                                                                               | `GoogleLoginResult`: where to go next and the account to remember ([google-sign-in.md](current-infrastructure/google-sign-in.md)) |                                                             |
| `POST /api/auth/verify-otp`                  | `src/app/api/auth/verify-otp/route.ts`                   | 2FA cookie                                                  | local `requestSchema` (4 to 6 digits, from `APP_CONFIG.otp`)                                                           | 204; Giddh's answer is read by `giddhLoginBodySchema`                                                                             | `POST /v2/verify-number`                                    |
| `POST /api/auth/resend-otp`                  | `src/app/api/auth/resend-otp/route.ts`                   | 2FA cookie                                                  | no body                                                                                                                | 204                                                                                                                               | `POST /generate-otp`                                        |
| `POST /api/auth/logout`                      | `src/app/api/auth/logout/route.ts`                       | none (works with or without a session)                      | no body                                                                                                                | 204, always; cookies are cleared even if Giddh fails                                                                              | `DELETE /users/{user}/destroy-session`                      |
| `GET /api/auth/session`                      | `src/app/api/auth/session/route.ts`                      | session                                                     | none                                                                                                                   | `PublicSession` from `src/lib/auth/session-schema.ts:toPublicSession`                                                             | none                                                        |
| `GET /api/companies`                         | `src/app/api/companies/route.ts`                         | session                                                     | none                                                                                                                   | `Company[]` from `src/features/companies/schema.ts:parseCompanies`                                                                | `GET /users/{user}/v2/companies`                            |
| `PUT /api/companies/selected`                | `src/app/api/companies/selected/route.ts`                | session                                                     | `src/features/companies/schema.ts:selectionSchema`                                                                     | `PublicSession`; 404 if the company is not in the user's own list; clears the branch                                              | same as `GET /api/companies`                                |
| `GET /api/branches`                          | `src/app/api/branches/route.ts`                          | session, company selected                                   | none                                                                                                                   | `Branch[]` from `src/features/companies/schema.ts:parseBranches`                                                                  | `GET /company/{company}/branch`                             |
| `PUT /api/branches/selected`                 | `src/app/api/branches/selected/route.ts`                 | session, company selected                                   | `selectionSchema`                                                                                                      | `PublicSession`; 404 if the branch is not in the list                                                                             | same as `GET /api/branches`                                 |
| `GET /api/claims`                            | `src/app/api/claims/route.ts`                            | session, scope in query                                     | `src/features/claims/schema.ts:claimsQuerySchema`                                                                      | `ClaimsPage` from `src/features/claims/schema.ts:parseClaimsPage`                                                                 | `POST /company/{company}/pettycash-manager/client-report`   |
| `GET /api/claims/{claim}`                    | `src/app/api/claims/[claim]/route.ts`                    | session, scope in query                                     | `workspaceSchema`                                                                                                      | `ClaimRecord` from `src/features/claims/record.ts:parseClaimRecord`, or `null` when Giddh refuses ([D21](decisions.md))           | `GET /company/{company}/pettycash-manager/ledger/{claim}`   |
| `POST /api/claims`                           | `src/app/api/claims/route.ts`                            | session, scope in body                                      | `src/features/claims/create-schema.ts:createClaimSchema`                                                               | 204                                                                                                                               | `POST /company/{company}/pettycash-manager/generate`        |
| `GET /api/financial-years`                   | `src/app/api/financial-years/route.ts`                   | session, company selected                                   | none                                                                                                                   | `FinancialYear[]`, read with the local `bodySchema`                                                                               | `GET /company/{company}/financial-year`                     |
| `GET /api/payment-modes`                     | `src/app/api/payment-modes/route.ts`                     | session, scope in query                                     | `src/features/claims/schema.ts:workspaceSchema`                                                                        | `Account[]` from `src/features/claims/create-schema.ts:parsePaymentModes`                                                         | `GET /company/{company}/brief-accounts`                     |
| `GET /api/accounts`                          | `src/app/api/accounts/route.ts`                          | session, scope in query                                     | `workspaceSchema`, and `type` through `src/features/claims/create-schema.ts:toClaimType`                               | `Account[]` from `src/features/claims/create-schema.ts:parseLineItemAccounts`                                                     | `GET /company/{company}/v3/account-search`, page after page |
| `POST /api/receipts`                         | `src/app/api/receipts/route.ts`                          | session, scope in query                                     | multipart field `file`; checks in `src/features/claims/server.ts:uploadReceipt` (see [13-security.md](13-security.md)) | 201 with the file id, from `src/features/claims/create-schema.ts:parseUploadedReceipt`                                            | `POST /company/{company}/ledger/upload`                     |
| `GET /api/companies/{company}/images/{file}` | `src/app/api/companies/[company]/images/[file]/route.ts` | session; `{company}` must be the selected company, else 404 | local `uploadedFileSchema` on Giddh's answer                                                                           | image bytes, `Cache-Control: private` ([D5](decisions.md))                                                                        | `GET /company/{company}/ledger/upload/{file}`               |

> [!WARNING]
> The three sign-in routes and log-out are **not** wrapped in `withSession`, because no
> session exists yet (or it may already be gone). They call
> `src/lib/api/route-handler.ts:errorResponse` themselves. Every other route must use `withSession`.

## Schemas Are the Source of Types

Do not write a request or response type by hand, and do not copy schema fields into a doc.
Read the schema file. The type is inferred from it (`z.infer`).

| What                                                                     | File                                   |
| ------------------------------------------------------------------------ | -------------------------------------- |
| Claims list query, scope, claim row, page                                | `src/features/claims/schema.ts`        |
| Create-claim body, form, accounts, upload answer, the body sent to Giddh | `src/features/claims/create-schema.ts` |
| Companies, branches, the "select" body                                   | `src/features/companies/schema.ts`     |
| Session cookie contents and what the browser may see                     | `src/lib/auth/session-schema.ts`       |
| Giddh sign-in answers (session or two-factor)                            | `src/lib/auth/login-response.ts`       |
| Our error body and error codes                                           | `src/types/api.ts`                     |

Two rules follow from this:

- **Both directions are checked.** The route checks what the browser sends, and the server checks what Giddh answers before any of it reaches the browser. Only the fields a schema names are passed on.
- **One bad row never hides a list.** `parseClaimsPage` checks each claim row on its own, leaves out a row it cannot read, and logs its field paths ([D14](decisions.md)).

## Response Shape

Success is the value itself. There is no envelope.

```ts
// 200: the typed value, as the schema file defines it
[{ "uniqueName": "...", "name": "..." }]
// 201: POST /api/receipts
{ "uniqueName": "..." }
// 204: no body (POST /api/claims, verify-otp, resend-otp, logout)
```

An error is always this shape (`src/types/api.ts:AppErrorBody`), with a matching HTTP status:

```json
{ "error": { "code": "unauthorized", "message": "Your session ended. Please sign in again." } }
```

`message` is safe to show to the person. It is our text from `src/messages/en.ts`, or
Giddh's own text for a 4xx, as the mobile app shows it.

| `code`         | Status      | When                                                                                                                                 | In the browser                                                                           |
| -------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `unauthorized` | 401         | No cookie, cookie not valid or expired, Giddh says the session ended, or the 2FA cookie is gone                                      | Cookies are cleared by the server. `apiClient` fires `SESSION_ENDED_EVENT`. Not retried. |
| `validation`   | 400         | Body or query fails its schema; no company selected                                                                                  | Not retried.                                                                             |
| `validation`   | 409         | The screen's company or branch is not the selected one                                                                               | Not retried. See below.                                                                  |
| `validation`   | 413, 415    | Receipt too large, or not a JPEG, PNG or WebP                                                                                        | Not retried.                                                                             |
| `validation`   | Giddh's 4xx | Giddh refused the call; `message` is Giddh's text                                                                                    | Not retried.                                                                             |
| `not_found`    | 404         | Selection not in the user's list; image not readable; Giddh 404                                                                      | Not retried.                                                                             |
| `server`       | Giddh's 5xx | Giddh failed; details are hidden                                                                                                     | Queries retry up to 2 times.                                                             |
| `network`      | 503         | Our server could not reach Giddh                                                                                                     | Queries retry up to 2 times.                                                             |
| `unknown`      | 500         | Anything that is not an `AppError`, such as an answer from Giddh in an unknown shape. Logged by `src/lib/api/log.ts:logServerError`. | Queries retry up to 2 times.                                                             |

The mapping from a Giddh failure is `src/lib/api/errors.ts:fromGiddhResponse`. The retry
rule is in `src/lib/api/query-client.ts:createQueryClient`. In the browser, `network` with
status 0 means our own server could not be reached.

> [!WARNING]
> A failed Giddh call is an error response. A route never answers `null` data to hide a failure.

> [!WARNING]
> Edge case in the code today: if Giddh answers HTTP 200 with a body that is not a success
> envelope, `fromGiddhResponse` builds a `validation` error that keeps status 200. The
> browser then gets our error body with a 200, and `apiClient` treats it as data, because it
> only reads the error body when the status is not ok. Not seen live. Raise it before
> relying on a new Giddh call that may answer this way.

## Error Handling

- On the server, throw `src/lib/api/errors.ts:appError` with a code from `APP_ERROR_CODE` and a status from `HTTP_STATUS`. Do not build a `NextResponse` for an error by hand.
- `withSession` catches everything. It passes Next's own signals on (`unstable_rethrow`), logs what is not an `AppError`, and answers with the error body.
- A sign-in call has no session yet, so Giddh's 401 there is a sign-in failure with Giddh's message, not an ended session.
- How screens show errors is in [18-error-handling.md](18-error-handling.md).

## Company and Branch Scope

The selected company and branch live in the session cookie. Screens that show company data
also **say** which company and branch they are showing:

- Params: `company` (required) and `branch` (empty text when the company has one branch). Schema: `src/features/claims/schema.ts:workspaceSchema`.
- Sent in the query by `GET /api/claims`, `GET /api/payment-modes`, `GET /api/accounts` and `POST /api/receipts`; in the body by `POST /api/claims`.
- The server compares them with the session in `src/features/companies/server.ts:assertWorkspace`. If they differ it answers **409** with code `validation`.

Why: another tab may have switched company. Without the check, this tab would get the
other company's claims, or save a claim into it ([D12](decisions.md)).

- The outbox treats 409 as "not now": the claim stays waiting until its company is selected again (`src/features/claims/outbox.ts`).
- `GET /api/financial-years` and `GET /api/branches` take no scope params. They answer for whatever company the session has.
- A company name sent by the browser is used for a Giddh call only after it matches the session.

## Creates Are Never Retried

`POST /api/claims` makes a claim in Giddh. The create call has no idempotency key that we
know of, so a second send could make the claim twice ([D13](decisions.md), [D15](decisions.md)).

- Mutations do not retry: `mutations: { retry: false }` in `createQueryClient`.
- The outbox sends a claim once. If the connection drops while online, the claim is marked `unconfirmed` and the person chooses "Send again" or "Remove". It is never re-sent by itself.
- A receipt upload is safe to repeat, so it is retried.
- The sign-in call is never replayed either: an MSG91 token works once ([D2](decisions.md)).
- One server-side retry exists for every Giddh call, creates included: `giddhRequest` sends again once when Giddh answers with a failure status **and** a `retry-after` of 5 seconds or less. Giddh has refused the first call in that case.

## Documenting a Route

This repo has no per-route doc folder. The table above is the home of every route. To add one:

1. Check the Giddh call is verified in [discovery.md](discovery.md) or [current-infrastructure/giddh-api.md](current-infrastructure/giddh-api.md). If not, add an open question and ask. Do not guess.
2. Add the path builder to `GIDDH_API` in `src/constants/giddh-api.ts`.
3. Write Zod schemas in the feature's schema file: one for the request, one for Giddh's answer. Export the inferred types.
4. Write the server function in the feature's `server.ts`. Call `giddhRequest` with `session` and `timezoneOffset`. For company data, check scope with `src/features/claims/server.ts:workspaceFromQuery` or `assertWorkspace`.
5. Add `src/app/api/<name>/route.ts`. Export the method wrapped in `withSession`. Read a JSON body with `src/lib/api/route-handler.ts:parseJsonBody`.
6. Add the URL to `API_ROUTES`, a method to the feature's `api.ts`, and a hook that uses a key from `src/constants/query-keys.ts:QUERY_KEYS`.
7. Add the path to the test "the BFF refuses calls without a session" in `e2e/smoke.spec.ts`.
8. Add a row to the table above, and the Giddh endpoint to [current-infrastructure/giddh-api.md](current-infrastructure/giddh-api.md).
