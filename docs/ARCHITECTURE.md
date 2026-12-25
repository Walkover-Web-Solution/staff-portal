---
covers:
  - "src/app/**"
  - "src/proxy.ts"
  - "src/lib/api/**"
  - "src/lib/auth/**"
  - "src/lib/pwa/**"
  - "src/components/providers/**"
  - "scripts/build-sw.mjs"
  - "next.config.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# System Architecture — Staff Portal

## Overview

Staff Portal is a Next.js App Router PWA where staff submit petty cash claims (expense and income) and follow their approval. It is a thin web client over the Giddh accounting API. The browser calls only our own `/api/*` route handlers (a BFF). Those call Giddh with a session id that lives in a sealed httpOnly cookie and never reaches the browser.

Pages are static shells with no private data, so the service worker can keep them. What a person has loaded is saved on the device by the app itself, so it can be shown offline and removed at log-out.

Related: stack and versions in [06-tech-stack.md](06-tech-stack.md), folders in [08-folder-structure.md](08-folder-structure.md), state in [11-state-management.md](11-state-management.md), routes in [05-navigation.md](05-navigation.md), BFF contracts in [12-api-guidelines.md](12-api-guidelines.md).

---

## Entry Points

| Entry            | File                                                      | What it does                                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root layout      | `src/app/layout.tsx`                                      | Fonts, brand CSS variables on `<html>`, `THEME_INIT_SCRIPT` before first paint, skip link, mounts `AppProviders`                                                                                                                             |
| App providers    | `src/components/providers/app-providers.tsx:AppProviders` | Query client, service worker registration, theme sync, offline banner, `OfflineProvider`, `SessionEndedListener`, toasts, and `FocusLoop`, which keeps Tab inside the app ([D17](decisions.md))                                              |
| Request gate     | `src/proxy.ts:proxy`                                      | Sends a visitor with no `pc_session` cookie to `/login`, unless the path is in `PUBLIC_ROUTES`. It checks that the cookie exists, nothing more. Its matcher skips `/api/`, `/_next/`, the manifest, icons and any path with a file extension |
| Signed-in shell  | `src/app/(app)/layout.tsx`                                | Header with `InstallButton` and `AppMenu`, then the page                                                                                                                                                                                     |
| Signed-out shell | `src/app/(auth)/layout.tsx`                               | Sign-in pages                                                                                                                                                                                                                                |
| BFF              | `src/app/api/`                                            | 15 `route.ts` files. See [12-api-guidelines.md](12-api-guidelines.md)                                                                                                                                                                        |
| Service worker   | `src/app/sw.ts`                                           | Bundled by `scripts/build-sw.mjs` after `next build` into `public/sw.js` (git-ignored). Reason: [D10](decisions.md)                                                                                                                          |
| Manifest         | `src/app/manifest.ts`                                     | Name, colour, icons and two shortcuts, built from `BrandConfig`                                                                                                                                                                              |
| Home             | `src/app/page.tsx`                                        | Redirects to `/petty-cash`                                                                                                                                                                                                                   |

---

## Integration Strategy

There is no mock layer. The UI has been wired to the Giddh **test** API through the BFF from the first screen ([D1](decisions.md)).

1. **Phase 1 (current, V1):** petty cash parity with the mobile app. Sign-in, company and branch, claims list, claim details, create claim, receipts.
2. **Phase 2 (V2, not started):** other voucher types as approval requests. `src/entries/registry.ts` holds the entry-type registry and `src/features/claims/entries.ts` registers expense and income in it. `src/lib/api/entry-requests.ts:EntryRequestService` is a contract only: the Giddh endpoints do not exist yet (Q15 in [discovery.md](discovery.md)).

Set aside: calling Giddh straight from the browser. It was merged and rolled back because Giddh refuses origins it has not registered ([D16](decisions.md)).

Key invariant: a screen never knows it talks to Giddh. Browser code knows only `API_ROUTES` and our own types. Giddh paths (`GIDDH_API`), headers and response shapes stop at the server.

---

## Layers

Calls go one way: pages → features → lib. Config, constants, messages and types are leaves.

| Layer             | Path                                                                           | May import                                                                                        | Must not                                                                     |
| ----------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Pages and layouts | `src/app/` except `src/app/api/`                                               | features, components, config, constants, lib, messages                                            | Call `fetch` (lint). Read the session cookie. Hold private data              |
| BFF routes        | `src/app/api/`                                                                 | `server.ts` and schemas of features, `src/lib/api/`, `src/lib/auth/`, config, constants, messages | Skip `withSession` on a signed-in call                                       |
| Features          | `src/features/`                                                                | shared UI, lib, config, constants, messages, `src/entries/`, other features                       | Call `fetch` from a component (lint). Import a `server.ts` into browser code |
| Shared UI         | `src/components/shared/`, `src/components/ui/`                                 | each other, lib, config, constants, messages                                                      | Import from `src/features/` (none does today)                                |
| Providers         | `src/components/providers/`                                                    | features, lib, shared UI                                                                          | —                                                                            |
| Lib               | `src/lib/`                                                                     | config, constants, messages, types, `src/entries/`                                                | Import from features or components (none does today)                         |
| Leaves            | `src/config/`, `src/constants/`, `src/messages/`, `src/types/`, `src/entries/` | nothing above them                                                                                | —                                                                            |

What enforces it:

- `eslint.config.mjs` bans `process.env` outside `src/config/env.ts` (plus `next.config.ts`, `playwright.config.ts`, `src/app/sw.ts` and the deploy script) and bans `fetch` in pages, layouts and components.
- `import "server-only"` at the top of `src/lib/api/giddh-client.ts`, `src/lib/api/route-handler.ts`, `src/lib/auth/session.ts`, `src/config/env.ts` and each feature's `server.ts` makes the build fail if browser code imports them.
- The import directions in the table are observed, not linted. The rest of [D8](decisions.md) (Giddh paths, page URLs, text and test ids each in one file) is also a convention with no lint rule. Hard rules are in [docs/AGENTS.md](AGENTS.md).

Inside a feature the split is by file: `api.ts` (browser calls through `apiClient`), `hooks.ts` (TanStack Query), `server.ts` (Giddh calls, server-only), `schema.ts` (Zod, shared by both sides), and a folder of components.

---

## Client Layer

- **Framework:** Next.js 16 App Router with React 19 and Cache Components (`cacheComponents: true` in `next.config.ts`).
- **Styling:** Tailwind CSS 4, tokens in `src/app/globals.css`. See [10-design-system.md](10-design-system.md).
- **UI Library:** shadcn/ui primitives over `radix-ui` in `src/components/ui/`.
- **Data Fetching:** in the browser only. Feature hook (TanStack Query) → feature `api.ts` → `src/lib/api/http-client.ts:apiClient` → `/api/*`. No server component fetches data.

### Rendering

| Rule                                                                                 | Where                                                                                                                                                                                                                   | Why                                                                                                                                                                      |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pages under `src/app/(app)/` are static shells: a `PageHeader` and one client screen | e.g. `src/app/(app)/petty-cash/page.tsx`                                                                                                                                                                                | Server-side redirects were remembered by Next's router and caused the "first click does nothing" bug. Shells with no data can also be kept offline ([D15](decisions.md)) |
| Both new-claim pages are built ahead of time                                         | `src/app/(app)/petty-cash/new/[type]/page.tsx:generateStaticParams`                                                                                                                                                     | So they open offline                                                                                                                                                     |
| Claim details is one fixed page; the claim is named in the query                     | `ROUTES.claimDetails`                                                                                                                                                                                                   | The service worker matches offline pages by exact path                                                                                                                   |
| Request-time reads sit inside `<Suspense>`                                           | `src/app/(auth)/login/page.tsx` (`getOtpWidgetConfig`, after `connection()`), `src/app/(auth)/login/verify/page.tsx` (`readPendingTwoFactor`)                                                                           | Cache Components prerenders everything outside Suspense ([D9](decisions.md), [D11](decisions.md))                                                                        |
| `readSession` calls `io()` before unsealing                                          | `src/lib/auth/session.ts:readSession`                                                                                                                                                                                   | Unsealing reads the clock; `io()` marks it as request-time work ([D14](decisions.md))                                                                                    |
| Screens wait in the browser before showing anything personal                         | `src/lib/use-hydrated.ts:useHydrated`, `src/features/companies/components/workspace-gate.tsx:WorkspaceGate`, `src/lib/api/use-queries-restored.ts:useQueriesRestored`, `src/components/shared/query-gate.tsx:QueryGate` | The first browser render must match the server HTML, and saved data arrives a moment later                                                                               |

`WorkspaceGate` is the company check. It waits for hydration and the saved data, then sends a person with no company to `/companies`, or with no branch (when the company has more than one) to `/branches`. Otherwise it renders the screen with `{ company, branch }`. Each `/api` route checks the same on the server; that is where the data is protected.

> [!WARNING]
> With Cache Components, Next keeps a page you leave mounted and hidden (React `<Activity>`). State survives, effects are cleaned up and run again when the page is shown. Consequences in this code ([D13](decisions.md)):
>
> - A finished form must reset itself: `src/features/claims/components/new-claim-form.tsx:NewClaimScreen` swaps in a new form once the page is hidden.
> - Element ids come from `useId`; two mounted pages must not share an id.
> - Tests must look only at the visible page.
> - The header must not start a request before the page below it has hydrated. `AppMenu` calls `useSession({ enabled: open })`; `OfflineProvider` uses `enabled: false`.

---

## Backend / Aggregation Layer

The BFF is the route handlers under `src/app/api/`. Eleven are wrapped in `src/lib/api/route-handler.ts:withSession`, which:

1. Reads and unseals the cookie (`readSession`). Missing or expired → 401.
2. Renews the Giddh session when less than 24 h is left (`src/lib/auth/renew-session.ts:renewIfNeeded`, one renewal per session at a time, [D3](decisions.md)).
3. Runs the handler with `{ request, session, params, timezoneOffset }`.
4. Turns any thrown value into `{ error: { code, message } }` (`errorResponse`). A 401 also clears the cookies.

The five routes under `src/app/api/auth/` that sign in or out (`otp-login`, `google-login`, `verify-otp`, `resend-otp`, `logout`) are not wrapped: they create or delete the cookie themselves.

Routes that return company data also call `src/features/companies/server.ts:assertWorkspace`. The screen sends the company and branch it is showing; if another tab switched, the answer is 409 instead of the other company's data ([D12](decisions.md)).

### Core Systems

1. **Giddh API** (`src/lib/api/giddh-client.ts`)
   - **Role:** the only data source. `giddhRequest` is the single function that talks to it. It adds `lang`, the browser's timezone as `z`, and `branchUniqueName` on company calls when the company has more than one branch ([D4](decisions.md)). It retries once only when Giddh sends `retry-after` of 5 s or less.
   - **Auth:** the `Session-Id` header (`HTTP_HEADER.giddhSession`), taken from the sealed cookie. Host comes from `GIDDH_API_URL` (test API, [D1](decisions.md)).
2. **MSG91 OTP widget** (`src/features/auth/lib/msg91-widget.ts`)
   - **Role:** a third-party script loaded in the browser on the sign-in page. It verifies an email or mobile number and hands back a one-time access token, which `POST /api/auth/otp-login` exchanges for a Giddh session ([D2](decisions.md)).
   - **Auth:** `MSG91_OTP_WIDGET_ID` and `MSG91_OTP_TOKEN_AUTH`, read per request ([D11](decisions.md)).

See [current-infrastructure/giddh-api.md](current-infrastructure/giddh-api.md) and [current-infrastructure/msg91-otp.md](current-infrastructure/msg91-otp.md) for the detail on each.

---

## Data Flow

```mermaid
flowchart LR
  subgraph Browser
    UI[Screens and hooks] --> AC[apiClient]
    UI <--> QC[TanStack Query cache]
    QC <--> IDB[(IndexedDB)]
    UI <--> LS[(URL and localStorage)]
    AC --> SW[Service worker]
  end
  SW -->|"/api/* with cookie"| BFF[Route handlers, withSession]
  BFF <--> CK[(Sealed session cookie)]
  BFF --> GC[giddhRequest]
  GC -->|Session-Id header| G[(Giddh test API)]
```

One read, end to end: `useClaims` → `claimsApi.list` → `apiClient.get` → `GET /api/claims` → `withSession` → `assertWorkspace` → `giddhRequest` → Giddh → `parseClaimsPage` (Zod, row by row) → JSON → query cache → saved to IndexedDB by `persistQueries`.

When any call answers 401, `apiClient` fires `SESSION_ENDED_EVENT`; `SessionEndedListener` clears the query cache and goes to `/login?reason=expired`. Error shapes and recovery are in [18-error-handling.md](18-error-handling.md).

---

## Service Worker

Rules in `src/app/sw.ts`, first match wins. Reasons: [D7](decisions.md) as changed by [D15](decisions.md).

| #   | Request                                                    | Strategy                                        | Cache            | Limits                                                         |
| --- | ---------------------------------------------------------- | ----------------------------------------------- | ---------------- | -------------------------------------------------------------- |
| 0   | Precache list: Next static files, `public/`, `/offline`    | Precache, injected at build                     | Serwist precache | `/offline` gets a new revision each build                      |
| 1   | Same origin, no `RSC` header, path in `OFFLINE_PAGES`      | `NetworkFirst`, 4 s timeout                     | `app-pages`      | Query string dropped from the key; 30 days                     |
| 2   | Same origin with the `RSC` header (in-app navigation data) | `NetworkOnly`                                   | —                | Offline, Next falls back to a full page load, served by rule 1 |
| 3   | Path matches `RECEIPT_IMAGE_PATH`                          | `CacheFirst`                                    | `receipt-images` | 60 images, 30 days; deleted at log-out                         |
| 4   | Any other `/api/` path                                     | `NetworkOnly`                                   | —                | Private data is never kept here                                |
| 5   | Everything else                                            | `defaultCache` from `@serwist/turbopack/worker` | Serwist defaults | —                                                              |

- Rules 1 and 3 keep only a final good answer (`onlyGoodAnswers`): never an error, never a redirect to sign-in.
- A document request that fails falls back to the precached `/offline` page.
- `skipWaiting` is false. `src/components/providers/update-prompt.tsx:UpdatePrompt` shows a toast and reloads only when the person accepts, so a half-filled form is not lost.
- `src/components/providers/pwa-provider.tsx:PwaProvider` registers `/sw.js` only in production (`IS_PRODUCTION`); `reloadOnOnline` is off.
- After sign-in, `src/lib/pwa/save-pages.ts:savePagesForOffline` fetches each page in `OFFLINE_PAGES` once so rule 1 has a copy.
- `next.config.ts` serves `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate`, so a new worker is always found.

> [!WARNING]
> A page opens offline only if its exact path is in `OFFLINE_PAGES` in `src/constants/routes.ts`. A new screen with a dynamic path segment will not be kept unless each concrete path is listed.

---

## Security Model

Detail is in [13-security.md](13-security.md). The shape:

1. **Access control:** `proxy` turns away visitors with no cookie (optimistic). Every data route validates the session in `withSession` and the selected company in `assertWorkspace`. Pages hold no data, so a forged cookie gets an empty shell and then the sign-in page.
2. **Secrets never leak:** the Giddh session id is sealed with `SESSION_PASSWORD` into the httpOnly `pc_session` cookie. The browser gets only `PublicSession` (user, company, branch, region). No token is written to localStorage or IndexedDB.
3. **Least privilege:** the BFF exposes only the calls the screens need. A company or branch selection is accepted only if Giddh lists it for the user.
4. **Write isolation:** the writes are `POST /api/claims`, `POST /api/receipts`, the two `selected` routes and the auth routes. A create is never retried, because a retry could make the claim twice ([D13](decisions.md), [D15](decisions.md)).

No Content-Security-Policy is set yet ([D9](decisions.md)); `next.config.ts` sets the other security headers.
