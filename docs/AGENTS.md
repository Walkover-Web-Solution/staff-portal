---
covers:
  - "src/**"
  - "eslint.config.mjs"
verified_at: adac69e
verified_on: 2026-12-25
---

# AI Agent Guidelines (Staff Portal)

Rules for AI coding agents working in the `staff-portal` repository. Read this before
you create or change any file. These rules override default agent behaviour.

> This is the **project-specific** rulebook. The repo-root `AGENTS.md` is the short
> entry point; this file holds the rules every change must follow. Each rule says why,
> and names the helper that already does the job. Use the helper; do not write a second one.

Section 11 is a checklist. Go through it before you say a change is done.

## 1. Architecture / Integration Phase

The app is fully integrated with the Giddh **test** API. Nothing is mocked in the app.

- The browser calls only our own `/api` routes (`src/app/api/`). Those routes call Giddh
  through `src/lib/api/giddh-client.ts`. A direct browser call to Giddh fails on our
  domain, because Giddh refuses an origin it does not know ([D16](decisions.md)).
- Pages and components **never** call `fetch`. They use a feature hook, which uses the
  feature's `api.ts`, which uses `apiClient` from `src/lib/api/index.ts`. ESLint blocks
  `fetch` in pages and components ([D8](decisions.md)).
- **Do not guess** a Giddh endpoint, field, validation or permission. The sources are
  [discovery.md](discovery.md) and [current-infrastructure/giddh-api.md](current-infrastructure/giddh-api.md).
  If it is not there, add an open question to section 5 of [discovery.md](discovery.md),
  with the next free Q number, and ask. Never build a fake endpoint or fake data to make a screen work.
- V1 holds only what the Petty Cash mobile app already does
  ([01-product-vision.md](01-product-vision.md)). A request for more is a change of
  direction: say so, and record it before building.
- Only the test API is used ([D1](decisions.md)). Never point the app at production.

## 2. Server vs Client Boundaries

- **Pages are plain shells.** A `page.tsx` or `layout.tsx` under `src/app/` holds no
  private data and does no session check or redirect on the server. Why: a server
  redirect was remembered by Next's router and made the first click on a company do
  nothing, and a shell with no data can be kept for offline use ([D15](decisions.md)).
  Two pages that hold no data are the only exceptions: `src/app/page.tsx` sends `/` to the
  claims list, and the sign-in code page goes back to sign-in when no sign-in is in
  progress ([05-navigation.md](05-navigation.md)). Do not copy them.
- **Data is protected in the API.** Every route under `src/app/api/` that returns or
  changes a person's data is wrapped in `src/lib/api/route-handler.ts:withSession`. Only
  the four sign-in and log-out routes under `src/app/api/auth/` are not, because they
  run before a session exists or end it. `src/proxy.ts` only turns away visitors with no
  session cookie. The gates in the browser are for navigation, not for safety.
- **Screens wait in the browser.** A screen that needs the company or branch is wrapped in
  `src/features/companies/components/workspace-gate.tsx:WorkspaceGate`. Anything that reads
  the address, storage or the device waits for `src/lib/use-hydrated.ts:useHydrated`, so
  the first paint matches the server.
- **Next keeps a page you left mounted but hidden.** So: get element ids from `useId`,
  stop listeners in effect clean-up, and in tests look only at visible elements
  ([D13](decisions.md)).
- Session tokens live only in the sealed httpOnly cookie (`src/lib/auth/`). **Never** put
  a token, the session or a secret in `localStorage`, IndexedDB, the address or a client
  bundle.
- Environment variables are read only in `src/config/env.ts`. ESLint blocks `process.env`
  everywhere else, except three build and test config files named in
  [09-coding-guidelines.md](09-coding-guidelines.md).
- This Next.js differs from older versions. Read the guide in `node_modules/next/dist/docs/`
  before using a Next API (root `AGENTS.md`).

## 3. Tech Stack Restrictions

One library per concern. Adding a second one needs the owner's yes.

- **Styling:** Tailwind v4 classes that use the theme tokens in `src/app/globals.css`.
  No other CSS files, no inline colour values.
- **Components:** the primitives in `src/components/ui/` (shadcn on `radix-ui`) and the
  app-wide ones in `src/components/shared/`. Look there before writing a new one.
- **Icons:** `lucide-react` only.
- **Charts:** none. The spending chart is drawn with plain elements in
  `src/features/claims/components/`. Do not add a chart library for one chart.
- **Animations:** `tw-animate-css` classes only.
- **Server data:** TanStack Query, with keys from `src/constants/query-keys.ts:QUERY_KEYS`.
- **Forms:** React Hook Form with a Zod schema. The Zod schema is the source of the type;
  do not write the type by hand.
- **Toasts:** `sonner`, through `src/components/ui/sonner.tsx`.
- **Theme:** our own `src/features/preferences/theme.ts`. Do not add a theme library.

## 4. ID Handling & Cross-System References

Every id comes from Giddh and is called `uniqueName`. They are different things; pass
the one the call needs.

| Id                        | Where it comes from                               | Used for                                                                                |
| ------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Company `uniqueName`      | `src/features/companies/schema.ts`                | The selected company in the session cookie, every company-scoped route, storage scope   |
| Branch `uniqueName`       | `src/features/companies/schema.ts`                | Sent only when the company has more than one branch ([D4](decisions.md)), storage scope |
| Claim `uniqueName`        | `src/features/claims/schema.ts`                   | The `id` query param of the claim details page                                          |
| Account `uniqueName`      | account search in `src/features/claims/server.ts` | Line items and the mode of payment of a new claim                                       |
| Receipt file `uniqueName` | answer of the upload route                        | `attachedFileUniqueNames` of a new claim ([D13](decisions.md))                          |

- A claim type is `expense` or `income` in the app and `expense` or `sales` in Giddh.
  Convert only through `src/constants/claims.ts:CLAIM_TYPE_API`.
- The server accepts a company or branch only if Giddh lists it for this person, and
  answers 409 when the screen asks for another company than the session holds
  ([D12](decisions.md)). Keep both checks in any new company-scoped route.
- A status or type the app does not know is shown without a badge. Never guess a label.

## 5. Fallback & Graceful Degradation

- **Every screen has four states:** loading, empty, error and offline. Use
  `src/components/shared/query-gate.tsx:QueryGate` around a query; it shows the right one.
  Use `src/components/shared/empty-state.tsx:EmptyState`,
  `src/components/shared/error-state.tsx:ErrorState` and
  `src/components/shared/loading-state.tsx:LoadingState`, not new ones.
- **One bad row never hides a list.** Check each row on its own, leave out a row in an
  unknown shape, and log its field paths ([D14](decisions.md)).
- **A create is never retried by itself**, because a retry can make the claim twice.
  In the upload queue, a claim whose send was cut off is marked "Not confirmed" and the
  person decides ([D15](decisions.md)). Two gaps are known and open: the online form has
  no such guard, and the server's Giddh client re-sends once on a short `retry-after`
  (items 2 and 6 in section 12 of [discovery.md](discovery.md)). Do not add a retry.
- **Offline is a normal state, not an error.** What the app has loaded is kept on the
  device and shown offline. A claim written offline goes to the outbox
  (`src/features/claims/outbox.ts`) and is shown apart from real claims. Any new screen
  that shows saved data must say it is a saved copy.
- **Every signed-in page opens offline.** Add a new one to
  `src/constants/routes.ts:OFFLINE_PAGES`, give it a fixed path with the item in the query
  (no dynamic path segment), or it will not open without a connection. Leave a page out
  only with a reason recorded in [decisions.md](decisions.md).
- **Log-out removes the person's data.** Anything new you keep on the device must be
  removed by `src/features/auth/forget-user.ts:forgetUser`.
- The API layer shows Giddh's own error text. Server errors are logged with the error's
  name, its message and field paths, never tokens or personal data (`src/lib/api/log.ts`).

## 6. Modifying Documentation

Docs are part of the change. In the same commit:

- A new or changed rule, helper or pattern: update this file.
- A choice with a reason someone may question later: add a numbered entry to
  [decisions.md](decisions.md). Never renumber old ones.
- Something you could not find out: add a question to section 5 of
  [discovery.md](discovery.md). Do not guess.
- A new route, param, storage key, env var, token or component: update the doc that owns
  it. [README.md](README.md) says which doc owns what.

## 7. Theme: every screen works in light and dark

- Use token classes only, such as `bg-background`, `text-foreground`, `bg-card`,
  `text-muted-foreground`, `border-border`, `bg-primary`, and the status tokens
  (`text-status-approved`, `bg-status-pending-bg`). <!-- verify:ignore -->
  They change with the theme by themselves.
- **Never** write a colour value (`#fff`, `rgb()`, `bg-white`, `text-black`,
  `bg-gray-100`) in a component. It will be wrong in one of the two themes. <!-- verify:ignore -->
  The few places that do so on purpose are listed in
  [10-design-system.md](10-design-system.md). Do not add more.
- A new colour is a new token: add it to `src/app/globals.css` with a light value and a
  dark value (the `.dark` block), then use its class. Check text contrast in both.
- Do not read the theme in a component to pick colours. If you really need it, use
  `src/features/preferences/theme.ts:useTheme`.
- Look at every new or changed screen in light and in dark before you finish.
  Details: [10-design-system.md](10-design-system.md).

## 8. Keyboard: everything works without a mouse

- Use real controls: `button`, `a` with `href`, `input`, `select`. No click handlers on
  a `div`. Then Tab, Shift+Tab, Enter and Space work by themselves.
- **Tab stays inside the app** and inside an open dialog. `src/lib/keyboard/focus-loop.ts`
  does this for every screen. Do not add another focus trap, and do not set a positive
  `tabIndex`.
- **Lists and choice groups take arrow keys.** Put
  `src/lib/keyboard/roving.ts:rovingKeyDown` on the container and
  `src/lib/keyboard/roving.ts:ROVING_ITEM` on each item. Arrow keys, Home and End then
  move between items, and Space opens a link like a button.
- **Dialogs** use `src/components/ui/dialog.tsx`, `src/components/ui/alert-dialog.tsx` or
  `src/components/shared/confirm-dialog.tsx:ConfirmDialog`. They keep focus inside, close
  on Esc and give focus back. Never build a dialog from a plain `div`.
- A search box above a list: Enter takes the first match, ArrowDown moves into the list
  (see `src/components/shared/selection-list.tsx`).
- Focus must be visible. Never remove the focus ring.
- A destructive action asks first, with `ConfirmDialog`.

## 9. State that must survive a reload

Where a value lives depends on what it is. Precedence when a screen opens:
**address, then remembered value, then default.**

| Kind of state                                     | Where it lives                                                          | How                                                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| A filter, search text, sort, tab or selected item | Query params in the address                                             | `src/lib/url-state.ts:writeUrlParams` and `src/lib/url-state.ts:readUrlParam`, names from `src/constants/url-params.ts:URL_PARAM` |
| The same, to offer again next visit               | `localStorage`, per person, company and branch                          | `src/lib/storage/local-store.ts`, keys from `src/constants/storage-keys.ts:STORAGE_KEYS`                                          |
| A form that is half written                       | A draft, saved on every change                                          | `src/features/claims/draft.ts:claimDraft`                                                                                         |
| A value used last time, to prefill                | `localStorage`                                                          | `src/features/claims/draft.ts:lastPaymentMode`                                                                                    |
| Something about the device (theme)                | `localStorage`, `device:` key, kept after log-out                       | `src/features/preferences/theme.ts`                                                                                               |
| The Google account that signed in last            | `localStorage`, `device:` key, kept after log-out ([D19](decisions.md)) | `src/features/auth/components/google-login-button.tsx`                                                                            |
| Data from the server                              | TanStack Query, saved to IndexedDB for offline                          | `src/lib/api/persist-queries.ts`                                                                                                  |
| Work not yet on the server                        | IndexedDB outbox                                                        | `src/features/claims/outbox.ts`                                                                                                   |

Rules:

- **A filter always goes in the address.** Add its name to `URL_PARAM`. Write only a
  value that differs from the default, so a plain address means the default view. Copy
  the pattern in `src/features/claims/filters.ts:useClaimsFilters`.
- Use `writeUrlParams` (it uses `history.replaceState`). Do not push a history entry for
  a filter, and never call it while the app is moving to another page: Next would cancel
  the move.
- **Never call `localStorage` or `indexedDB` directly.** Use `readStored` and `writeStored`
  from `src/lib/storage/local-store.ts`, and `src/lib/storage/idb.ts`. Every value read back is checked with a Zod schema, so an
  old value can never break a screen.
- A key is `device:` (kept after log-out) or `user:` (removed at log-out, and when
  another person signs in). Per-company data takes the company and branch in its key.
- Reading the address needs `useSearchParams` inside `<Suspense>`, or `readUrlParam`
  after `useHydrated`.
- A message that must survive a full page load uses `src/lib/flash.ts:flashSuccess`.

## 10. Text, constants, layout and tests

- **No text in components.** Every word a person reads comes from `src/messages/en.ts`
  through `src/messages/index.ts:messages`, with `src/messages/index.ts:formatMessage`
  for values. Why: one place to review wording, and white-label later ([D6](decisions.md)).
- **No magic strings or numbers.** Routes come from `src/constants/routes.ts:ROUTES` and
  `src/constants/routes.ts:API_ROUTES`, statuses and types from `src/constants/claims.ts`,
  limits and sizes from `src/config/app.ts:APP_CONFIG`, brand values from
  `src/config/brand.ts:getBrandConfig`.
- **Phone first.** Build for a 390 px wide screen, then widen. Nothing may scroll
  sideways. Touch targets use the `min-h-touch` class. <!-- verify:ignore -->
- **One main action per screen**, and every screen starts with
  `src/components/shared/page-header.tsx:PageHeader`: a title, a one-line hint, and the
  main action, which becomes a bar at the bottom on a phone.
- **Every field you type in has a placeholder**, from `src/messages/en.ts`: an example
  or a short hint, such as the `0.00` of an amount. A choice list starts with a line that
  says what to do. A date field keeps the browser's own hint. A placeholder never
  replaces the label; every field keeps its label too.
- **Every control has a `data-testid`** from `src/constants/test-ids.ts:TEST_IDS`.
- **Every change has a test.** Logic gets a Vitest test beside the file; a screen gets a
  component test; a flow that touches sign-in, routing, the address, the manifest, the service worker or keyboard handling gets a check in `e2e/smoke.spec.ts`. See [19-testing.md](19-testing.md).
- Keep files small and named for one job. Put a feature's code in its folder under
  `src/features/`; see [08-folder-structure.md](08-folder-structure.md).

## 11. Checklist before you finish

Run `npm run check` and `npm run build`. Then answer each line with yes.

- [ ] Works in light and in dark, with token classes only.
- [ ] Works on a phone-sized screen with no sideways scroll, and on a wide screen.
- [ ] Every control is reachable with Tab, has a visible focus ring, and works with
      Enter or Space. Lists and choice groups take arrow keys. Dialogs close on Esc.
- [ ] Filters, search and selection are in the address and come back after a reload.
- [ ] What the person would expect to find again (last filter, a half-written form) is
      remembered through the storage wrapper, and removed at log-out.
- [ ] Loading, empty, error and offline states are shown with the shared components.
- [ ] No `fetch` in a page or component, no `process.env` outside `src/config/env.ts`,
      no token outside the cookie.
- [ ] All text is in `src/messages/en.ts`; routes, keys and numbers are constants.
- [ ] Every field has a label and a placeholder.
- [ ] Every new control has a test id; new logic has a test.
- [ ] No Giddh endpoint, field or rule was guessed.
- [ ] The docs that own what you changed are updated, and a decision is recorded if you
      made one.
