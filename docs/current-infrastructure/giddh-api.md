---
covers:
  - "src/lib/api/giddh-client.ts"
  - "src/lib/api/errors.ts"
  - "src/constants/giddh-api.ts"
  - "src/constants/regions.ts"
  - "src/features/*/server.ts"
  - "src/lib/auth/login-response.ts"
  - "src/lib/auth/renew-session.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# Giddh API

The accounting backend behind the app. Every company, branch, account, claim and receipt
lives in Giddh. This doc is the Giddh API **as this app uses it**, not a full reference.

> [!WARNING]
> **Test API only ([D1](../decisions.md)).** The app calls the Giddh test host and nothing
> else. Never point it at production. Never guess an endpoint, a field or a rule: Giddh's
> docs and its real behaviour differ in several places (see
> [Known Behaviours](#known-behaviours-verified-live)). If it is not here or in
> [discovery.md](../discovery.md), add an open question there and ask.

## Role

Source of truth for users and sessions, companies, branches, financial years, accounts,
petty cash claims and receipt files. The app keeps no database of its own. Approving and
rejecting claims happens in the Giddh panel, not in this app.

## Connection

- **Env var(s):** `GIDDH_API_URL` (its default in `src/config/env.ts` is the test host) and `GIDDH_API_URL_UK` (optional, empty by default). Setup is in [15-environment-setup.md](../15-environment-setup.md).
- **Client:** `src/lib/api/giddh-client.ts:giddhRequest`. It is the only code that calls Giddh, and it runs only on the server.
- **Auth:** the header `Session-Id` with the Giddh session id from our sealed cookie (`HTTP_HEADER.giddhSession`). Sign-in calls carry no session.
- **Access posture:** read and write, as the signed-in user. Writes: sign in, renew and end a session, upload a receipt, create a claim. No call deletes a claim or a file.

What `giddhRequest` adds to every call:

| Added                    | Value                                                                                                                            | Why                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Header `Accept`          | `application/json`                                                                                                               | —                                                                            |
| Header `cache-control`   | `no-cache`                                                                                                                       | As the Giddh panel sends it ([discovery.md](../discovery.md) section 3)      |
| Header `Content-Type`    | `application/json` for a JSON body; left to `fetch` for an upload                                                                | A multipart upload needs its own boundary                                    |
| Query `lang`             | `APP_CONFIG.apiLanguage`                                                                                                         | As the panel sends it                                                        |
| Query `z`                | The browser's timezone as `UTC+HH:MM`, from the `x-timezone-offset` header (`src/lib/formatters/date.ts:toGiddhTimezone`)        | As the panel sends it. Left out when the browser sent no offset.             |
| Query `branchUniqueName` | The selected branch, on paths starting `/company/`, only when the company has more than one branch and the caller did not set it | Branch mode follows the Giddh panel ([D4](../decisions.md), provisional, Q5) |

- Nothing is cached: every call uses `cache: "no-store"`.
- **UK host.** A session whose region is `GB` uses `GIDDH_API_URL_UK` when it is set, otherwise the default host (`src/lib/api/giddh-client.ts:giddhBaseUrl`). The region comes from `loggedInRegion` in the sign-in answer (`src/constants/regions.ts:toRegion`). Sign-in itself always uses the default region, because choosing a region before sign-in is still open (Q4). `.env.example` leaves the UK host empty until a UK test host is confirmed.
- **Google sign-in** is the one call that carries `HTTP_HEADER.giddhAccessToken` (`Access-Token`): the Google token, on `GIDDH_API.googleLogin`, sent as `GET` with no body ([google-sign-in.md](google-sign-in.md)).

## Entities / Tables / Endpoints

`{user}` and `{company}` are unique names from the session. All paths are built in `src/constants/giddh-api.ts`.

| Name                                                      | Purpose                                                                                                                                |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /v2/auth-login`                                     | Sign in with the MSG91 token. Answers a session, or a two-factor challenge (`AUTHENTICATE_TWO_WAY`). See [msg91-otp.md](msg91-otp.md). |
| `POST /v2/verify-number`                                  | Finish two-factor sign-in. `countryCode` is sent as text.                                                                              |
| `POST /generate-otp`                                      | Send a new two-factor code.                                                                                                            |
| `PUT /users/{user}/increment-session`                     | Renew the session ([D3](../decisions.md)). Answers a full sign-in body with a new session.                                             |
| `DELETE /users/{user}/destroy-session`                    | End the session at log-out. A failure is ignored; our cookies are cleared anyway.                                                      |
| `GET /users/{user}/v2/companies`                          | Companies the user can open.                                                                                                           |
| `GET /company/{company}/branch`                           | Branches. Sent with an empty `branchUniqueName` on purpose, so every branch is listed.                                                 |
| `GET /company/{company}/financial-year`                   | Financial years, for the "financial year to date" period.                                                                              |
| `GET /company/{company}/brief-accounts`                   | Modes of payment. `count=0` (all rows) and `group` = `PAYMENT_MODE_GROUPS`.                                                            |
| `GET /company/{company}/v3/account-search`                | Accounts for line items. `group` = `LINE_ITEM_ACCOUNT_GROUPS`, 50 rows a page.                                                         |
| `POST /company/{company}/ledger/upload`                   | Store one receipt. Multipart field `file`.                                                                                             |
| `GET /company/{company}/ledger/upload/{file}`             | Read a stored file as base64, with the session. Used for receipt images.                                                               |
| `POST /company/{company}/pettycash-manager/client-report` | The user's claims. Query `page` and `count` (50); body is the date range.                                                              |
| `POST /company/{company}/pettycash-manager/generate`      | Create a claim. Query `entryType`.                                                                                                     |

Built in `GIDDH_API` but **not called**:

| Name                                                                      | Why not                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GIDDH_API.receiptImage` (`/company/{company}/image/{file}`)              | Answers without any session (Q18). Receipts are read through `ledger/upload/{file}` instead ([D5](../decisions.md)).                                                                                                                          |
| `GIDDH_API.claim` (`/company/{company}/pettycash-manager/ledger/{claim}`) | Giddh's docs call it "for admin"; a plain employee's access is unverified (Q8). Used by `GET /api/claims/{claim}` for a claim's lines and last change; a refusal becomes `null` and the loaded lists are used alone ([D21](../decisions.md)). |

## Schema / Shape

Every JSON answer uses one envelope (`src/types/api.ts:GiddhEnvelope`). `giddhRequest`
returns `body` when the HTTP status is ok **and** `status` is `"success"`; otherwise it throws.

```ts
type GiddhEnvelope<T> = {
  status: "success" | "error";
  body?: T; // the data, on success
  code?: string; // e.g. "SESSION_EXPIRED_OR_INVALID"
  message?: string; // Giddh's text; shown to the person for a 4xx
};
```

The create body, exactly as the mobile app sends it and as verified live
(`src/features/claims/create-schema.ts:toGiddhClaimBody`):

```ts
// POST /company/{company}/pettycash-manager/generate?entryType=expense   (or sales)
{
  description: string,
  transactions: [{ amount: number, particular: string /* account uniqueName */, name: string }],
  attachedFileUniqueNames: string[],   // ids from ledger/upload
  entryType: "Expense" | "Sales",      // capitalised in the body, lower case in the query
  entryDate: "DD-MM-YYYY",
  chequeNumber: "",
  baseAccount: { name: string, uniqueName: string }   // mode of payment; Giddh does not store it
}
```

- Dates are `DD-MM-YYYY` (`APP_CONFIG.apiDateFormat`). A session expiry is `DD-MM-YYYY HH:mm:ss`, read by `src/lib/formatters/date.ts:fromApiDateTime`.
- "Income" in the app is `sales` in Giddh (`src/constants/claims.ts:CLAIM_TYPE_API`).
- For the fields we read from each answer, read the Zod schemas. They are listed in [12-api-guidelines.md](../12-api-guidelines.md). Do not copy them here.

## Functions We Call

| Function                   | Returns                                                                             | Used by                                                               |
| -------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `GIDDH_API.otpLogin`       | Session or two-factor body, read by `src/lib/auth/login-response.ts:parseLoginBody` | `POST /api/auth/otp-login`                                            |
| `GIDDH_API.googleLogin`    | The same session or two-factor body, read by `parseLoginBody`                       | `POST /api/auth/google-login`                                         |
| `GIDDH_API.verifyOtp`      | Sign-in body, read by `giddhLoginBodySchema`                                        | `POST /api/auth/verify-otp`                                           |
| `GIDDH_API.resendOtp`      | Nothing we read                                                                     | `POST /api/auth/resend-otp`                                           |
| `GIDDH_API.renewSession`   | Sign-in body with a new session                                                     | `src/lib/auth/renew-session.ts:renewIfNeeded`, from any session route |
| `GIDDH_API.logout`         | Nothing we read                                                                     | `POST /api/auth/logout`                                               |
| `GIDDH_API.companies`      | Rows read by `parseCompanies`                                                       | `GET /api/companies`, `PUT /api/companies/selected`                   |
| `GIDDH_API.branches`       | Rows read by `parseBranches`                                                        | `GET /api/branches`, `PUT /api/branches/selected`                     |
| `GIDDH_API.financialYears` | Start and end of each year                                                          | `GET /api/financial-years`                                            |
| `GIDDH_API.paymentModes`   | Rows read by `parsePaymentModes`, sorted by name                                    | `GET /api/payment-modes`                                              |
| `GIDDH_API.accountSearch`  | Rows read by `parseLineItemAccounts`; only rows of type `ACCOUNT_RESULT_TYPE`       | `GET /api/accounts`                                                   |
| `GIDDH_API.uploadReceipt`  | The file id, read by `parseUploadedReceipt`                                         | `POST /api/receipts`                                                  |
| `GIDDH_API.uploadedFile`   | The file as base64                                                                  | `GET /api/companies/{company}/images/{file}`                          |
| `GIDDH_API.claims`         | One page of claims grouped by date, read by `parseClaimsPage`                       | `GET /api/claims`                                                     |
| `GIDDH_API.createClaim`    | Nothing we read                                                                     | `POST /api/claims`                                                    |

## Known Behaviours (verified live)

Seen live against the test API, unless the row names Giddh's docs. Sources: [discovery.md](../discovery.md) sections 8 to 11.

| Behaviour                                                                                                                                                                                  | What the app does                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| **Approved claims lose their receipts.** After approval `fileNames` comes back holding nulls.                                                                                              | Nulls are dropped; an approved claim shows no receipts ([D14](../decisions.md)). Pending and rejected claims keep them. |
| **`attachedFileUniqueNames` is the receipt key that works.** Giddh's docs show `attachedFiles`, and their own sample stores no file. <!-- verify:ignore -->                                | We send `attachedFileUniqueNames` (Q20, closed).                                                                        |
| **Mode of payment is not stored.** `baseAccount` is accepted and comes back as "Others"; the approver picks it again.                                                                      | Still required and still sent, as the mobile app does (Q16). Do not show it as saved.                                   |
| **`entryType` is lower case in the query** (`expense`, `sales`). The docs list upper case.                                                                                                 | Lower case, as verified.                                                                                                |
| **`client-report` is a `POST`.** The docs list it as `GET` with a body.                                                                                                                    | `POST`.                                                                                                                 |
| **Claims come grouped by date**, and the list holds the user's own claims plus claims others made on accounts shared with the user.                                                        | Groups are flattened; details show "Created by" (Q21). Paging stops when `page` reaches `totalPages`.                   |
| **A claim with several accounts changes its total on approval.**                                                                                                                           | Not changed here; it is a product decision (Q22). The list also shows only the first account name.                      |
| **Giddh checks the request origin.** It finds the white-label tenant from `Origin`, and answered "White label with domain … not found" for our domain when the browser called it directly. | All calls go through our server ([D16](../decisions.md)).                                                               |
| **Receipt images are open by address.** `image/{file}` answers without a session.                                                                                                          | Not used; see above (Q18).                                                                                              |
| **Upload echoes the whole file** as base64 in its answer.                                                                                                                                  | The route returns only the id.                                                                                          |
| **Uploaded files are never deleted.** No delete call is in scope.                                                                                                                          | A removed photo stays in Giddh ([D13](../decisions.md)).                                                                |
| **`v3/account-search` gives no page total.**                                                                                                                                               | Read page after page until one comes back short, 40 pages at most (`APP_CONFIG.accountsMaxPages`).                      |
| **Payment modes come in a different order on each call.**                                                                                                                                  | Sorted by name.                                                                                                         |
| **Sessions last 48 hours on test.**                                                                                                                                                        | Sliding renewal ([D3](../decisions.md)).                                                                                |
| **An MSG91 token works once.** A replay gets 401 "Invalid access token provided."                                                                                                          | The sign-in call is never retried ([D2](../decisions.md)).                                                              |
| **`loggedInRegion` is spelled several ways** (`IN`, `IND`, `GB`, `UK`).                                                                                                                    | `toRegion` accepts all four.                                                                                            |
| **A status or type we do not know** can appear (deposits exist in Giddh, Q17).                                                                                                             | Shown with no badge or label, never guessed ([D12](../decisions.md)).                                                   |

## Degradation

There is no fallback data. A failed Giddh call becomes one of our errors
(`src/lib/api/errors.ts:fromGiddhResponse`); the shape and codes are in [12-api-guidelines.md](../12-api-guidelines.md).

| Giddh answers                                                  | We answer                                      | Then                                                                                         |
| -------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 401, or code `SESSION_EXPIRED_OR_INVALID`, on a signed-in call | 401 `unauthorized`, cookies cleared            | The app goes to sign-in                                                                      |
| 401 on a sign-in call                                          | 401 `validation` with Giddh's message          | Shown to the person; the session is not touched                                              |
| 5xx                                                            | Same status, `server`, generic text            | Queries retry up to 2 times                                                                  |
| 404                                                            | 404 `not_found` with Giddh's message           | Shown                                                                                        |
| Any other failure                                              | Same status, `validation` with Giddh's message | Shown as it is, as the mobile app does                                                       |
| Nothing (cannot connect)                                       | 503 `network`                                  | Queries retry; offline, the app shows saved lists ([D15](../decisions.md))                   |
| A failure status with `retry-after` of 5 seconds or less       | One more try after that wait                   | As the Giddh panel does                                                                      |
| A success in a shape we do not know                            | 500 `unknown`, field paths logged              | One unreadable claim row is skipped instead ([D14](../decisions.md))                         |
| HTTP 200 with a body that is not a success envelope            | Our error body, but with status 200            | An edge case in the code; see the warning in [12-api-guidelines.md](../12-api-guidelines.md) |

- A failed session renewal is ignored: the current session keeps working until it expires.
- A failed `destroy-session` is ignored: log-out always clears our cookies.

## Reference Docs

- Giddh's public API docs index: `https://giddh.com/api/llms.txt`. These are the **production** docs. Use them as a reference only; the app still calls the test host, and where the docs and a live test disagree, the live test wins (table above).
- The test docs check is in [discovery.md](../discovery.md) section 7, the production docs check in section 10.
