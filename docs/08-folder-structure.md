---
covers:
  - "src/**"
  - "scripts/**"
  - "e2e/**"
  - "components.json"
  - "tsconfig.json"
verified_at: adac69e
verified_on: 2026-12-25
---

# 08 Folder Structure

`@/` is an alias for `src/` (`tsconfig.json`). Route groups in brackets, `(app)` and `(auth)`, do not appear in the URL.

```
staff-portal/
├── src/
│   ├── app/                  # routes only: pages are thin shells, no logic
│   │   ├── (app)/            # signed-in pages: companies, branches, petty-cash/...
│   │   ├── (auth)/           # login, login/verify
│   │   ├── api/              # BFF route handlers, the only code that reaches Giddh
│   │   ├── offline/          # fallback page the service worker precaches
│   │   ├── layout.tsx        # root layout: fonts, theme script, AppProviders
│   │   ├── page.tsx          # "/" redirects to /petty-cash
│   │   ├── manifest.ts       # PWA manifest, built from BrandConfig
│   │   ├── sw.ts             # service worker source (built to public/sw.js)
│   │   └── globals.css       # design tokens and the only stylesheet
│   ├── features/             # one folder per feature
│   │   ├── auth/             # sign-in calls, MSG91 widget, log-out, forget-user
│   │   ├── claims/       # list, filters, search, export, create, drafts, outbox, receipts
│   │   ├── companies/    # session hook, company and branch pickers and switcher, Account, WorkspaceGate
│   │   ├── navigation/   # side menu and what it offers
│   │   ├── planned/      # previews of parts that do not work yet
│   │   └── preferences/      # theme
│   ├── components/
│   │   ├── ui/               # shadcn primitives (button, dialog, input, ...)
│   │   ├── shared/           # app-wide blocks (PageHeader, QueryGate, SelectionList, ...)
│   │   └── providers/        # mounted once by AppProviders (offline, PWA, focus loop, ...)
│   ├── lib/                  # code with no feature knowledge
│   │   ├── api/              # apiClient, giddhRequest, withSession, errors, query client, persistence
│   │   ├── auth/             # sealed session cookie, renewal, login response, two-factor cookie
│   │   ├── files/        # image type sniffing, image shrinking, saving a text file
│   │   ├── formatters/       # currency, dates, date ranges
│   │   ├── keyboard/         # focus loop (Tab), roving (arrow keys)
│   │   ├── pwa/              # install prompt, online status, offline page saving, cache names
│   │   ├── storage/          # localStorage wrapper, IndexedDB wrapper
│   │   └── *.ts              # flash, url-state, use-copy, use-hydrated, utils
│   ├── entries/              # entry-type registry and types (V2-ready)
│   ├── config/               # app.ts (numbers), brand.ts, env.ts, otp-widget.ts
│   ├── constants/            # one file per topic: routes, query-keys, storage-keys, ...
│   ├── messages/         # en.ts holds all user-facing text (planned.ts: the previews); index.ts exports it
│   ├── types/                # api.ts: Giddh envelope and our error shape
│   ├── test/                 # memory-idb.ts, an IndexedDB stand-in for unit tests
│   └── proxy.ts              # request gate: is there a session cookie at all?
├── e2e/                      # Playwright smoke tests
├── scripts/                  # build-sw.mjs, run after next build; deploy-embarko.mjs, run by the Deploy workflow, with live-version.mjs
├── public/                   # icons/ (app icon, see 10-design-system.md); sw.js is generated here and git-ignored
└── docs/                     # source of truth for architecture (YOU ARE HERE)
```

## Inside a feature

`src/features/claims/` is the fullest example. Not every feature has every file.

| File                                                                                              | Runs        | Holds                                                                                        |
| ------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `src/features/claims/api.ts`                                                                      | browser     | Calls to our own `/api/*` through `apiClient`. One object per feature, here `claimsApi`      |
| `src/features/claims/hooks.ts`, `src/features/claims/create-hooks.ts`                             | browser     | TanStack Query hooks that wrap the calls                                                     |
| `src/features/claims/server.ts`                                                                   | server only | Giddh calls through `giddhRequest`, used by the route handlers                               |
| `src/features/claims/schema.ts`, `src/features/claims/create-schema.ts`                           | both        | Zod schemas, parsers for Giddh answers, the types the screens use                            |
| `src/features/claims/filters.ts`, `src/features/claims/draft.ts`, `src/features/claims/outbox.ts` | browser     | State kept in the URL or on the device. See [11-state-management.md](11-state-management.md) |
| `src/features/claims/components/`                                                                 | browser     | Screens and their parts. A page imports one screen from here                                 |
| `src/features/claims/*.test.ts`                                                                   | Vitest      | Tests sit beside the file they test                                                          |

## Placement Rules

| New thing                                | Goes in                                                                                                                                 | Also touch                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screen                                   | `src/app/(app)/<path>/page.tsx` as a shell: `PageHeader` plus one client screen from `src/features/<feature>/components/`               | Add the URL to `ROUTES` in `src/constants/routes.ts`. Add it to `OFFLINE_PAGES` so it opens offline (every signed-in page should), and to `PUBLIC_ROUTES` if a signed-out visitor may open it. Wrap the screen in `WorkspaceGate` if it needs a company. Routes and deep links: [05-navigation.md](05-navigation.md) |
| BFF route                                | `src/app/api/<name>/route.ts`, handlers wrapped in `withSession`                                                                        | URL in `API_ROUTES` (`src/constants/routes.ts`); Giddh path in `GIDDH_API` (`src/constants/giddh-api.ts`); Giddh call in the feature's `server.ts`; parser in its `schema.ts`; browser call in its `api.ts`; hook with a key from `QUERY_KEYS`. Contract rules: [12-api-guidelines.md](12-api-guidelines.md)         |
| Constant                                 | `src/constants/<topic>.ts`, as an `as const` object with its derived type                                                               | A number or limit that someone may tune goes in `APP_CONFIG` (`src/config/app.ts`). A brand value goes in `BrandConfig` (`src/config/brand.ts`). A test id goes in `TEST_IDS` (`src/constants/test-ids.ts`)                                                                                                          |
| User-facing text                         | `src/messages/en.ts`, read as `messages.<group>.<key>`                                                                                  | Fill placeholders with `formatMessage`. Brand names are `{brandName}` placeholders, never typed in                                                                                                                                                                                                                   |
| Stored preference                        | Key in `STORAGE_KEYS` (`src/constants/storage-keys.ts`); read and write only through `src/lib/storage/local-store.ts` with a Zod schema | Choose the prefix: `device:` stays after log-out, `user:` is removed by `clearUserStorage`. Per company and branch, build the key with `scoped`. See [11-state-management.md](11-state-management.md)                                                                                                                |
| Filter or other view state               | Name in `URL_PARAM` (`src/constants/url-params.ts`); read and write with `src/lib/url-state.ts`                                         | See [11-state-management.md](11-state-management.md)                                                                                                                                                                                                                                                                 |
| Large or binary data on the device       | A store in `OFFLINE_DB` (`src/constants/storage-keys.ts`), used through `src/lib/storage/idb.ts`                                        | Add the store to the list in `open` in that file and raise `OFFLINE_DB.version`, or it is never created. Clear it in `src/features/auth/forget-user.ts:forgetUser`                                                                                                                                                   |
| Shared component                         | `src/components/shared/` when two or more features use it and it knows no feature                                                       | Text comes in as props or from `messages`. It must not import from `src/features/`                                                                                                                                                                                                                                   |
| UI primitive                             | `src/components/ui/`, in the shadcn style set in `components.json`                                                                      | Tokens and variants: [10-design-system.md](10-design-system.md)                                                                                                                                                                                                                                                      |
| Feature-only component                   | `src/features/<feature>/components/`                                                                                                    | —                                                                                                                                                                                                                                                                                                                    |
| App-wide behaviour with no UI of its own | `src/components/providers/`, mounted in `src/components/providers/app-providers.tsx:AppProviders`                                       | —                                                                                                                                                                                                                                                                                                                    |
| Helper with no feature knowledge         | `src/lib/<topic>/`; a hook is named `use-<name>.ts`                                                                                     | Must not import from features or components                                                                                                                                                                                                                                                                          |
| Feature                                  | `src/features/<name>/` with the files in the table above                                                                                | —                                                                                                                                                                                                                                                                                                                    |
| Env var                                  | Schema in `src/config/env.ts`, the only reader of `process.env`                                                                         | `.env.example` and [15-environment-setup.md](15-environment-setup.md)                                                                                                                                                                                                                                                |
| Unit or component test                   | Beside the code, `<name>.test.ts` or `<name>.test.tsx`                                                                                  | [19-testing.md](19-testing.md)                                                                                                                                                                                                                                                                                       |
| End-to-end test                          | `e2e/`                                                                                                                                  | [19-testing.md](19-testing.md)                                                                                                                                                                                                                                                                                       |
| Entry type (V2)                          | Register it with `registerEntry` from `src/entries/registry.ts`, as `src/features/claims/entries.ts` does                               | Blocked on Giddh endpoints, Q15 in [discovery.md](discovery.md)                                                                                                                                                                                                                                                      |

> [!WARNING]
>
> - `components.json` declares a `@/hooks` alias, but there is no hooks folder under `src/`. Hooks live in their feature (`hooks.ts`) or in `src/lib/`.
> - `public/sw.js`, `next-env.d.ts` and the `.tsbuildinfo` files are generated. Do not edit or commit them.
> - A page with a dynamic path segment is not kept for offline use unless every concrete path is in `OFFLINE_PAGES`. That is why claim details is `/petty-cash/claim?id=…` and not a path per claim ([D15](decisions.md)).

Which layer may import which is in [ARCHITECTURE.md](ARCHITECTURE.md#layers).
