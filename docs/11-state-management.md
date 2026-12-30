---
covers:
  - "src/lib/api/query-client.ts"
  - "src/lib/api/persist-queries.ts"
  - "src/lib/storage/**"
  - "src/lib/url-state.ts"
  - "src/lib/auth/session*.ts"
  - "src/constants/query-keys.ts"
  - "src/constants/storage-keys.ts"
  - "src/constants/url-params.ts"
  - "src/features/claims/*.ts"
  - "src/features/auth/forget-user.ts"
  - "src/components/providers/**"
verified_at: adac69e
verified_on: 2026-12-25
---

# 11 State Management

Each piece of state has one owner. There is no global store besides the TanStack Query cache, and no React context of our own.

**Precedence for what a screen shows first: URL > stored preference > default.** In code: `filtersFromUrl() ?? readStored(key, filtersSchema) ?? DEFAULT_CLAIMS_FILTERS` in `src/features/claims/filters.ts:useClaimsFilters`. A shared link or a reload must show the same view, so the address wins ([D15](decisions.md)).

## Who Owns What

`{company}`, `{branch}` and `{type}` are unique names. Every localStorage key also carries the `sp:` prefix (`STORAGE_PREFIX`), shown below.

| Data                                                                                      | Owner                                                                                                                         | Stored where                                                                                                                                                   | Cleared when                                                                                                                                          |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Giddh session id, its expiry, region, user, selected company and branch                   | Server: `src/lib/auth/session.ts`                                                                                             | Sealed httpOnly cookie `pc_session`. It expires with the Giddh session                                                                                         | `POST /api/auth/logout`; any 401 answer (`errorResponse` calls `clearSession`); expiry. Rewritten on renewal and when a company or branch is selected |
| Contact waiting for the two-factor OTP                                                    | Server: `src/lib/auth/pending-two-factor.ts`                                                                                  | Sealed httpOnly cookie `pc_2fa`, 10 minutes                                                                                                                    | OTP verified; a sign-in that needs no second step; `clearSession`; expiry                                                                             |
| What the browser may know of the session (`PublicSession`: user, company, branch, region) | TanStack Query, `QUERY_KEYS.session`                                                                                          | Memory and IndexedDB                                                                                                                                           | Log-out; session ended                                                                                                                                |
| Companies, branches, financial years, payment modes, accounts, claims                     | TanStack Query, keys from `QUERY_KEYS`                                                                                        | Memory (dropped after 7 days unused) and IndexedDB database `staff-portal`, store `cache`, one record `queries`                                                | Log-out; a different person signs in; session ended. A saved copy older than 7 days is ignored                                                        |
| Claims filters: period, custom dates, status, order, search                               | `src/features/claims/filters.ts:useClaimsFilters`                                                                             | React state, mirrored to the URL (`period`, `from`, `to`, `status`, `sort`, `q`) and, without the search, to localStorage `sp:user:filters:{company}:{branch}` | URL: with the page. Storage: log-out; a different person signs in                                                                                     |
| Search text on the company and branch lists                                               | `src/components/shared/selection-list.tsx:SelectionList`                                                                      | React state, mirrored to the URL (`q`). Not stored                                                                                                             | With the page                                                                                                                                         |
| Which claim is open                                                                       | The URL                                                                                                                       | `id` on `/petty-cash/claim`                                                                                                                                    | —                                                                                                                                                     |
| Theme: system, light or dark                                                              | `src/features/preferences/theme.ts:useTheme`                                                                                  | localStorage `sp:device:theme`                                                                                                                                 |
| Google account that signed in last (name, email, photo address)                           | `src/features/auth/components/google-login-button.tsx:GoogleLoginButton`, read with `useStored`                               | localStorage `sp:device:last-google-account`. Kept after log-out ([D19](decisions.md))                                                                         |
| Whose data is on this device                                                              | `src/components/providers/offline-provider.tsx:OfflineProvider`                                                               | localStorage `sp:user:owner`                                                                                                                                   | Log-out. Rewritten when a different person signs in                                                                                                   |
| Status each claim had when last seen                                                      | `src/features/claims/updates.ts:useUpdates`                                                                                   | localStorage `sp:user:seen:{company}:{branch}`                                                                                                                 | Log-out; a different person signs in                                                                                                                  |
| Mode of payment used last                                                                 | `src/features/claims/draft.ts:lastPaymentMode`                                                                                | localStorage `sp:user:payment-mode:{company}:{branch}`                                                                                                         | Log-out; a different person signs in                                                                                                                  |
| Claim being written                                                                       | React Hook Form in `src/features/claims/components/new-claim-form.tsx`, mirrored by `src/features/claims/draft.ts:claimDraft` | Memory and localStorage `sp:user:draft:{company}:{branch}:{type}`, with the earlier claim's name at the end for a correction or a copy                         | Saved, discarded or "start over" (`close`); the form is empty; log-out; a different person signs in                                                   |
| Photos of the claim being written                                                         | `src/features/claims/create-hooks.ts:useReceipts`                                                                             | React state (files and preview URLs). An uploaded photo is also named in the draft; one still waiting for a connection is not                                  | With the form                                                                                                                                         |
| Claims waiting to upload, with their photos                                               | `src/features/claims/outbox.ts:outbox`                                                                                        | Module memory and IndexedDB store `outbox`                                                                                                                     | Sent; removed by the person; log-out; a different person signs in. **Not** when the session ends                                                      |
| Receipt photos already opened                                                             | Service worker                                                                                                                | Cache Storage `receipt-images`                                                                                                                                 | Log-out; a different person signs in; 60 photos or 30 days                                                                                            |
| Page shells                                                                               | Service worker                                                                                                                | Cache Storage `app-pages`                                                                                                                                      | Never by the app: they hold no private data. 30 days                                                                                                  |
| A success message that must outlive a full page load                                      | `src/lib/flash.ts`                                                                                                            | sessionStorage `sp:flash`                                                                                                                                      | When shown, or after 4 seconds                                                                                                                        |
| Online or offline, install prompt, "hydrated", "saved data restored"                      | Small stores read with `useSyncExternalStore`                                                                                 | Not stored                                                                                                                                                     | —                                                                                                                                                     |

The two clean-up paths:

- **Log-out or a different person** → `src/features/auth/forget-user.ts:forgetUser`: clears the query cache, every `sp:user:` key (`clearUserStorage`), the outbox, the saved lists and the `receipt-images` cache. `OfflineProvider` runs it, keeping only the new session query, when `sp:user:owner` names someone other than the signed-in user.
- **Session ended** (any 401) → `src/components/providers/session-ended-listener.tsx:SessionEndedListener` clears the query cache only. The saved lists follow, because an empty cache deletes the IndexedDB record. A draft and waiting claims stay for the same person to sign in again ([D15](decisions.md)).

## Server State

No server component fetches data. Everything from Giddh is fetched in the browser by a TanStack Query hook that calls a feature `api.ts`, which calls our BFF. The flow is in [ARCHITECTURE.md](ARCHITECTURE.md#data-flow).

Defaults, set once in `src/lib/api/query-client.ts:createQueryClient`:

| Setting                | Value                                                          | Why                                                                               |
| ---------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `staleTime`            | 30 s                                                           | The default for everything but claims ([D14](decisions.md))                       |
| `gcTime`               | 7 days (`APP_CONFIG.offline.cacheMaxAgeMs`)                    | Lists must stay in memory, and so on the device, long enough to be useful offline |
| `refetchOnWindowFocus` | off                                                            | —                                                                                 |
| Query `retry`          | up to 2, never for `unauthorized`, `validation` or `not_found` | A retry cannot fix those                                                          |
| Mutation `retry`       | never                                                          | A repeated create could make the claim twice ([D13](decisions.md))                |
| Online state           | set from `navigator.onLine` at start                           | TanStack assumes a connection; an app opened offline must not                     |

Exceptions:

- **Claims** (`src/features/claims/hooks.ts:useClaims`): `staleTime` 0 (`APP_CONFIG.claimsStaleMs`) and refetch on focus, because an approver can act at any moment ([D14](decisions.md)). It is an infinite query, 50 rows a page, and `select` removes rows that two pages share.
- **Create claim** (`src/features/claims/create-hooks.ts:useCreateClaim`): `networkMode: "always"`, so TanStack never holds the call back; offline, the form puts the claim in the outbox instead.

Query keys are built only in `src/constants/query-keys.ts`:

| Key builder                 | Shape                                       | Scope                                                   |
| --------------------------- | ------------------------------------------- | ------------------------------------------------------- |
| `QUERY_KEYS.session`        | `["session"]`                               | the signed-in person                                    |
| `QUERY_KEYS.companies`      | `["companies"]`                             | the signed-in person                                    |
| `QUERY_KEYS.branches`       | `["branches", company]`                     | company                                                 |
| `QUERY_KEYS.financialYears` | `["financial-years", company]`              | company                                                 |
| `QUERY_KEYS.paymentModes`   | `["payment-modes", { company, branch }]`    | company and branch                                      |
| `QUERY_KEYS.accounts`       | `["accounts", { company, branch }, type]`   | company, branch and claim type                          |
| `QUERY_KEYS.claims`         | `["claims", { company, branch, from, to }]` | company, branch and period                              |
| `QUERY_KEYS.claimsAll`      | `["claims"]`                                | prefix that matches every claims list, for invalidation |

How the cache is changed:

- Selecting a company or branch writes the server's answer straight in: `setQueryData(QUERY_KEYS.session, session)` in `src/features/companies/hooks.ts`.
- Creating a claim, or the outbox sending one, invalidates `QUERY_KEYS.claimsAll`.
- The refresh button on the claims list also invalidates `QUERY_KEYS.session`, because another tab may have switched company.
- `useSession({ enabled: false })` reads what is cached without asking the server. `OfflineProvider` and `useOutboxSync` use it, and the header menu asks only once it is open; see the warning in [ARCHITECTURE.md](ARCHITECTURE.md#rendering).
- `src/features/claims/create-hooks.ts:useCachedClaim` finds the claim for the details screen in the lists already loaded for this company and branch. `useClaimRecord` adds its lines and last change when Giddh gives them (Q8 in [discovery.md](discovery.md)).

### Saved for offline use

`src/lib/api/persist-queries.ts:persistQueries`, started by `OfflineProvider`:

1. Reads the saved record once and `hydrate`s it if it is under 7 days old. Data already loaded from the server is newer and is kept.
2. Then saves the whole cache (`dehydrate`) after each `updated` or `removed` event: at once after a quiet spell, at most every 300 ms (`APP_CONFIG.offline.saveDelayMs`) while results keep coming, and immediately on `pagehide` or when the tab is hidden.
3. An empty cache deletes the record.

`src/lib/api/use-queries-restored.ts:useQueriesRestored` is false until step 1 is done. Screens wait for it before they say "nothing saved".

> [!WARNING]
> Whatever goes into the query cache is written to the device and stays until log-out. Never put a token, or anything the person could not already see on screen, into query data.

## Client State

| Kind                                                  | Pattern                                               | Example                                                                                                                            |
| ----------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| UI-only (a dialog is open, text typed in a picker)    | `useState` in the component                           | The account search in `src/features/claims/components/account-picker.tsx`                                                          |
| Form fields                                           | React Hook Form with `zodResolver`                    | `useForm<ClaimForm>` with `claimFormSchema` in `src/features/claims/components/new-claim-form.tsx`; line items use `useFieldArray` |
| A value several components follow, kept outside React | A module-level store read with `useSyncExternalStore` | `useOutbox`, `useInstall`, `useOnlineStatus`, `useTheme`                                                                           |
| View state worth sharing or reloading                 | React state mirrored to the URL                       | `useClaimsFilters`, `SelectionList`                                                                                                |

Form validation runs twice with the same rules. The browser uses `claimFormSchema`; `POST /api/claims` uses `createClaimSchema`, which extends it (`src/features/claims/create-schema.ts`). Every form change is also written to the draft through `useWatch`.

The outbox (`src/features/claims/outbox.ts`) is a small state machine: `OUTBOX_STATE` is `waiting`, `sending`, `failed` or `unconfirmed`. `syncOutbox` sends the signed-in person's `waiting` claims for the selected company and branch, oldest first, one at a time. A claim whose send may have reached Giddh becomes `unconfirmed` and is never sent again by itself ([D15](decisions.md)). Each claim carries its `owner`; `useOutbox` shows only that person's claims.

## Persistence

| Where         | Through                                                                                          | Use it for                                 | Notes                                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| URL query     | `src/lib/url-state.ts:readUrlParam`, `src/lib/url-state.ts:writeUrlParams`; names in `URL_PARAM` | Filters, search text, the open claim       | Written with `history.replaceState`, so Back still leaves the page. Only values that differ from the default are written (`filtersToUrl`)          |
| localStorage  | `src/lib/storage/local-store.ts` only; keys in `STORAGE_KEYS`                                    | Small preferences and the draft            | Every read is checked with a Zod schema; a bad or old value reads as null. If storage is blocked or full, nothing is remembered and nothing breaks |
| IndexedDB     | `src/lib/storage/idb.ts`; stores in `OFFLINE_DB`                                                 | Saved lists and waiting claims with photos | Every call rejects when IndexedDB is missing; callers treat that as "nothing saved"                                                                |
| Cache Storage | The service worker; names in `SW_CACHE`                                                          | Page shells and opened receipt photos      | Rules in [ARCHITECTURE.md](ARCHITECTURE.md#service-worker)                                                                                         |
| Cookies       | `src/lib/auth/session.ts`, server only; names in `COOKIE`                                        | The session and the two-factor step        | httpOnly and sealed with `SESSION_PASSWORD`. Browser code cannot read them. See [13-security.md](13-security.md)                                   |

Key prefixes in `src/constants/storage-keys.ts`:

- `device:` keys describe the device and stay after log-out. Today: `STORAGE_KEYS.theme`.
- `user:` keys (`USER_KEY_PREFIX`) hold one person's work. `clearUserStorage` removes every key that starts with it. Keys per company and branch are built with `scoped`.

Two places read or write browser storage without the wrapper, both on purpose: `src/features/preferences/theme-script.ts` (an inline script that must run before React, so it cannot import anything) and `src/lib/flash.ts` (sessionStorage).

## Rules

- Fetch data in the browser through a feature hook. A page or layout never reads the session or calls Giddh, or it stops being a static shell ([D15](decisions.md)).
- Build query keys only with `QUERY_KEYS`, and put the company and branch in the key of anything that belongs to them. Then a switch can never show another company's data.
- Never store a token or session id in the browser. The session stays in the cookie.
- Touch localStorage only through `src/lib/storage/local-store.ts`, with a schema.
- Anything new that holds a person's data must be removed by `forgetUser`: use a `user:` key, or add the clean-up there.
- Read the URL or storage only after the first render: inside `WorkspaceGate`, after `useHydrated`, or through `useSyncExternalStore` with an empty server snapshot. Otherwise the first render will not match the server HTML.
- Do not call `writeUrlParams` while the app is moving to another page. Next would take the new address as the place to be and cancel the move.
- A page you leave stays mounted and hidden. Give a component that depends on the company and branch a `key` built from them, as `ClaimsScreen` and `NewClaimScreen` do, so it starts fresh after a switch.
- Never retry a create by itself. If it is unknown whether Giddh got the claim, the person decides.

> [!WARNING]
>
> - The address counts as "naming filters" only when it has `period` or `status`. `from` and `to` alone are ignored (`filtersFromUrl`).
> - Switching company or branch does not delete the other company's draft or filters; each is stored under its own key and comes back when that company is selected again.
> - `STORAGE_KEYS.installDismissed` exists but nothing uses it at this commit.
