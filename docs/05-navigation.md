---
covers:
  - "src/constants/routes.ts"
  - "src/constants/url-params.ts"
  - "src/proxy.ts"
  - "src/app/**/page.tsx"
  - "src/app/**/layout.tsx"
  - "src/lib/url-state.ts"
  - "src/app/manifest.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# 05 Navigation Structure

Every page URL is built from `src/constants/routes.ts:ROUTES`; never type a path in a
component ([D8](decisions.md)). The rules every change must follow are in [docs/AGENTS.md](AGENTS.md). The BFF endpoints
(`API_ROUTES` in the same file) are listed in [12-api-guidelines.md](12-api-guidelines.md).
What each screen does step by step is in [04-user-journeys.md](04-user-journeys.md).

## Top-level Routes

| Route                    | Screen                                                        | Purpose                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                      | `src/app/page.tsx:RootPage`                                   | Redirects to `/petty-cash`. No screen of its own.                                                                                                  |
| `/login`                 | `src/app/(auth)/login/page.tsx:LoginPage`                     | Sign in with email or mobile OTP (MSG91 widget).                                                                                                   |
| `/login/verify`          | `src/app/(auth)/login/verify/page.tsx:VerifyOtpPage`          | Two-factor code. Redirects to `/login` when no sign-in is in progress.                                                                             |
| `/companies`             | `src/app/(app)/companies/page.tsx:CompaniesPage`              | Choose a company. First stop after sign-in.                                                                                                        |
| `/branches`              | `src/app/(app)/branches/page.tsx:BranchesPage`                | Choose a branch, only for a company with more than one.                                                                                            |
| `/petty-cash`            | `src/app/(app)/petty-cash/page.tsx:PettyCashPage`             | Home: spending, what changed since the last visit, claims list with search, sorting and download, claims waiting to upload.                        |
| `/petty-cash/new`        | `src/app/(app)/petty-cash/new/page.tsx:ChooseClaimTypePage`   | What to raise, as tiles. No link in the app leads here today.                                                                                      |
| `/petty-cash/new/[type]` | `src/app/(app)/petty-cash/new/[type]/page.tsx:NewClaimPage`   | New-claim form. `type` is `expense` or `income`; anything else is not found. Both are built ahead of time (`generateStaticParams`).                |
| `/petty-cash/claim`      | `src/app/(app)/petty-cash/claim/page.tsx:ClaimPage`           | One claim, read-only. Which claim is in `?id=`.                                                                                                    |
| `/coming-soon/[feature]` | `src/app/(app)/coming-soon/[feature]/page.tsx:ComingSoonPage` | A preview of a part that does not work yet ([D21](decisions.md)). `feature` is a `PLANNED` value; anything else is not found. Built ahead of time. |
| `/offline`               | `src/app/offline/page.tsx:OfflinePage`                        | Shown by the service worker when a page cannot load offline. Has a "Try again" button that reloads.                                                |

Other addresses the app answers: the web manifest (`src/app/manifest.ts`, start page
`/petty-cash`, shortcuts to both new-claim forms), the service worker file built by
`scripts/build-sw.mjs`, and the BFF under `src/app/api/`.

There is no `not-found`, `error` or `loading` file under `src/app/`, so those cases use
Next's defaults (see [18-error-handling.md](18-error-handling.md)).

### Layouts

| Group    | Layout                                 | Used by                                                                     | What it adds                                                                                                                                            |
| -------- | -------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| root     | `src/app/layout.tsx:RootLayout`        | every page                                                                  | Theme script, skip link to `#main`, providers (`src/components/providers/app-providers.tsx:AppProviders`), offline banner, toasts.                      |
| `(auth)` | `src/app/(auth)/layout.tsx:AuthLayout` | `/login`, `/login/verify`                                                   | A centred column and the install button. No header, no menu.                                                                                            |
| `(app)`  | `src/app/(app)/layout.tsx:AppLayout`   | `/companies`, `/branches`, `/coming-soon/…`, everything under `/petty-cash` | Sticky header with the side menu button, brand name, install button and Account button; the side menu beside the page from `lg` up; `<main id="main">`. |
| none     | the page itself                        | `/offline`                                                                  | Its own `<main>`; it must work from the precache alone.                                                                                                 |

### Who can reach what

There are no roles in the app. Every signed-in person sees the same screens; which claims
come back is decided by Giddh (section 4 of [discovery.md](discovery.md)). Access is checked in three places:

| Check                               | Where                                                                                | What it does                                                                                                                                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Is there a session cookie at all?   | `src/proxy.ts:proxy`                                                                 | No `pc_session` cookie and the path is not in `PUBLIC_ROUTES` (`/login`, `/login/verify`, `/offline`): redirect to `/login`. It does not validate the cookie. API routes, Next internals and files with an extension are skipped by its matcher. |
| Is the session valid?               | every BFF route, `src/lib/api/route-handler.ts:withSession`                          | 401 ends the session in the browser and opens `/login?reason=expired`. **This is the check that protects data** ([D15](decisions.md)).                                                                                                           |
| Is a company (and branch) selected? | `src/features/companies/components/workspace-gate.tsx:WorkspaceGate`, in the browser | No company: `router.replace` to `/companies`. Company with more than one branch and none chosen: `/branches`.                                                                                                                                    |

| Route                                                                                                     | Needs cookie | Needs company and branch (`WorkspaceGate`)                          |
| --------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------- |
| `/login`, `/login/verify`, `/offline`                                                                     | no           | no                                                                  |
| `/companies`                                                                                              | yes          | no                                                                  |
| `/branches`                                                                                               | yes          | company only (`BranchPicker` redirects to `/companies` without one) |
| `/petty-cash`, `/petty-cash/claim`, `/petty-cash/new`, `/petty-cash/new/[type]`, `/coming-soon/[feature]` | yes          | yes                                                                 |

- Pages are plain shells with no private data, the same for everyone. Do not add a server-side session check or redirect to a page: it brings back the "first click does nothing" bug ([D15](decisions.md)).
- A signed-in person who opens `/login` is not sent away; `proxy` only redirects signed-out visitors.

## Navigation Model

A side menu names the company, the list and everything that can be raised or followed. No breadcrumbs, tabs or command palette.

| Piece          | Where                                                                                                                 | What it holds                                                                                                                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header         | `src/app/(app)/layout.tsx:AppLayout`                                                                                  | In the brand colour: the side menu button (below `lg`), the brand name as drawn in its logo (`BrandWordmark`, not a link), `InstallButton` when the browser can install, and the Account button. Sticky at the top on every signed-in screen.                                   |
| Side menu      | `src/features/navigation/components/side-menu.tsx:SideMenu`; in a narrow window `SideMenuButton` opens it as a dialog | The company and branch with a switch panel (`src/features/companies/components/workspace-switcher.tsx`), Requests (the list), Raise a request, Follow up. Entries come from `src/features/navigation/raise-options.ts`; those that do not work yet carry a "Coming soon" badge. |
| Account        | `src/features/companies/components/app-menu.tsx:AppMenu` (a dialog)                                                   | Name and email, Schedule a meeting (external link, new tab), sales and support emails with copy, theme picker, Log out.                                                                                                                                                         |
| Primary action | `action` prop of `src/components/shared/page-header.tsx:PageHeader`                                                   | One per screen. On a phone it is a full-width bar fixed to the bottom, inside the safe area; from the `sm` breakpoint up it sits beside the title. No screen uses it today.                                                                                                     |
| Form actions   | `src/features/claims/components/new-claim-form.tsx:NewClaimScreen`                                                    | Cancel and Send for approval: a bar that sticks to the bottom of the form on a phone, a card beside the form from `lg` up.                                                                                                                                                      |
| Way back       | per screen                                                                                                            | "Back to requests" on claim details (in the bar that stays in view), the new-claim form and the previews, Cancel on the form, the browser's Back everywhere. The header has no back button.                                                                                     |

How the screens connect:

| From                          | Action                              | To                                                           |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| sign-in success               | `router.replace`                    | `/petty-cash` (or `/login/verify` first)                     |
| `/petty-cash` with no company | `WorkspaceGate`                     | `/companies`, then `/branches` if needed, then `/petty-cash` |
| side menu                     | Expense or income                   | `/petty-cash/new/expense` or `/petty-cash/new/income`        |
| side menu                     | a planned entry                     | `/coming-soon/…`                                             |
| claim details                 | Correct and send again, Raise again | `/petty-cash/new/{type}?correct=…` or `?copy=…`              |
| new-claim form                | saved, kept offline, or discarded   | `/petty-cash`                                                |
| `/petty-cash`                 | tap a claim                         | `/petty-cash/claim?id=…`                                     |
| any `/api` 401                | `SessionEndedListener`              | `/login?reason=expired`                                      |
| log out                       | `router.replace`                    | `/login`                                                     |
| installed app shortcut        | manifest                            | a new-claim form directly                                    |

Things that change how navigation behaves here:

- **Next keeps a page you left mounted but hidden** ([D13](decisions.md)). A half-written claim survives a look at another screen. The filters effect runs again when the list is shown again.
- **Offline, a move between screens is a full page load.** In-app page data (`RSC` requests) is never cached, so Next falls back to loading the whole page, which the service worker serves from the saved shells ([D15](decisions.md)). A normal toast would be lost in that reload; use `src/lib/flash.ts:flashSuccess` for a success message that must survive it.
- **Only the pages in `OFFLINE_PAGES` open offline.** A new signed-in page that should work offline must be added there. `/login` is not in the list.
- **Keyboard:** arrow keys inside lists, Tab loops inside the app or the open dialog. Details in [10-design-system.md](10-design-system.md).

## Deep-link Conventions

What a screen shows is in its address, so a reload or a shared link shows the same view.
All names come from `src/constants/url-params.ts:URL_PARAM`.

| Param             | Constant                                    | Page                                     | Values                                                                                                   | Default (not written) |
| ----------------- | ------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------- |
| `period`          | `URL_PARAM.period`                          | `/petty-cash`                            | a `DATE_PRESET` value: `thisMonth`, `lastMonth`, `thisQuarter`, `lastQuarter`, `financialYear`, `custom` | `thisMonth`           |
| `from`, `to`      | `URL_PARAM.from`, `URL_PARAM.to`            | `/petty-cash`                            | `DD-MM-YYYY`, written only when `period=custom`                                                          | none                  |
| `status`          | `URL_PARAM.status`                          | `/petty-cash`                            | a `CLAIM_FILTER` value: `all`, `pending`, `approved`, `rejected`                                         | `all`                 |
| `sort`            | `URL_PARAM.sort`                            | `/petty-cash`                            | a `CLAIM_SORT` name, such as `amount-desc`                                                               | Giddh's own order     |
| `q`               | `URL_PARAM.search`                          | `/petty-cash`, `/companies`, `/branches` | search text                                                                                              | empty                 |
| `id`              | `URL_PARAM.claim`                           | `/petty-cash/claim`                      | the claim's `uniqueName`                                                                                 | required              |
| `correct`, `copy` | `URL_PARAM.correct`, `URL_PARAM.copy`       | `/petty-cash/new/[type]`                 | `uniqueName` of the claim to start from                                                                  | none                  |
| `reason`          | `LOGIN_REASON` in `src/constants/routes.ts` | `/login`                                 | `expired`                                                                                                | none                  |

Example: `/petty-cash?period=lastMonth&status=rejected`.

Rules:

1. **Only values that differ from the default are written** (`src/features/claims/filters.ts:filtersToUrl`). The default view has a clean address.
2. **Write with `src/lib/url-state.ts:writeUrlParams`, read with `readUrlParam`.** It uses `history.replaceState`, so changing a filter adds no history entry and Back still leaves the page. Other params are kept.
3. **Never call `writeUrlParams` while the app is moving to another page.** Next would take the new address as the place to be and cancel the move (comment in `src/lib/url-state.ts`).
4. **Order of precedence on the claims list:** the address, then the filters this person last used for this company and branch (localStorage), then the default (`src/features/claims/filters.ts:useClaimsFilters`). The address counts only when it has `period`, `status`, `sort` or `q`; `from` and `to` alone are ignored (`filtersFromUrl`). Search text is never stored on the device.
5. **A bad value never breaks the screen.** Filters are parsed with Zod and fall back to the default.
6. **Screens read the address only in the browser**, after `WorkspaceGate` or `useHydrated`, so the first paint matches the server HTML.
7. Never put a token, the session or personal data in the address ([13-security.md](13-security.md)).

### Why a claim is `/petty-cash/claim?id=` and not a path segment

Claim details moved from `/petty-cash/{id}` to one fixed page with the id in the query ([D15](decisions.md)).

- A fixed page is the same for every claim, so the service worker can keep **one** shell and open any claim offline. Its `withoutQuery` plugin in `src/app/sw.ts` stores a page under its path without the query string.
- Build the link with `ROUTES.claim(claimId)`, which encodes the id. `ROUTES.claimDetails` is the bare page, used for the offline list.
- `src/features/claims/components/claim-details.tsx:ClaimDetailsScreen` reads `id` with `useSearchParams`, inside `<Suspense>` in the page.
- The claim is found in the claims lists already loaded or saved for the selected company and branch; `GET /api/claims/{claim}` only adds its lines and last change. A link to a claim that is in none of the lists shows "Open this request from the list" (Q8 in [discovery.md](discovery.md)).
- Follow the same pattern for any new entity page that must open offline: one fixed route, the entity in the query, add the route to `OFFLINE_PAGES`.

> [!TODO]
> Two gaps between the constants and the screens, found while reading the code:
> `reason=expired` is written by `SessionEndedListener` but `LoginPage` never reads it, and
> the comment on `URL_PARAM.search` names the account list, but
> `src/features/claims/components/account-picker.tsx:AccountPicker` keeps its search in
> component state. Whether to build or drop each needs a human.
