---
covers:
  - "eslint.config.mjs"
  - ".prettierrc.json"
  - "tsconfig.json"
  - "src/**/*.ts"
  - "src/**/*.tsx"
verified_at: adac69e
verified_on: 2026-12-25
---

# 09 Coding Guidelines

Style and how-to for this codebase. The rules a change **must** follow are in
[docs/AGENTS.md](AGENTS.md); this doc does not repeat them. It says how the code is written
and gives short recipes for the common jobs.

## Language & Style

- **TypeScript, strict.** `tsconfig.json` also turns on `noUncheckedIndexedAccess`, so
  `list[0]` may be undefined and must be checked (`files[open] ?? ""`, `items.at(-1)`).
  Imports from `src/` use the `@/` alias.
- **Prettier** (`.prettierrc.json`): 100 columns, double quotes, semicolons, trailing
  commas, and Tailwind classes sorted by `prettier-plugin-tailwindcss`.
- **ESLint** (`eslint.config.mjs`): Next's `core-web-vitals` and `typescript` sets, then
  `eslint-config-prettier`, then the project rules in the table below.
- **Before a commit**, `.husky/pre-commit` runs `lint-staged`: ESLint with fixes and
  Prettier on the staged files. `npm run check` runs the type check, ESLint, the format
  check and the unit tests; CI runs the same ([20-deployment.md](20-deployment.md)).

### What the lint config enforces

| Rule                                                      | Where it applies                                                                                                               | What it stops                                                                               | Do this instead                                                                                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `no-restricted-properties` on `process.env`               | Everywhere except `src/config/env.ts`, `next.config.ts`, `playwright.config.ts`, `src/app/sw.ts`, `scripts/deploy-embarko.mjs` | Reading env in feature code                                                                 | Import from `src/config/env.ts` on the server. Hand a value to the browser as a prop, as `src/app/layout.tsx` does with `pwaDisabled`     |
| `no-restricted-globals` on `fetch`                        | `src/app/**/page.tsx`, `src/app/**/layout.tsx`, `src/components/**`, `src/features/**/components/**`                           | A page or component calling the network                                                     | A feature hook, which calls the feature's `api.ts`, which calls `src/lib/api/http-client.ts:apiClient`                                    |
| `@typescript-eslint/consistent-type-imports`              | Everywhere                                                                                                                     | A type imported as a value                                                                  | `import type { X }` or `import { type X, y }`                                                                                             |
| `react-hooks` recommended set (from `eslint-config-next`) | Everywhere                                                                                                                     | Reading a ref during render, setting state straight in an effect, wrong effect dependencies | See [React rules that bite here](#react-rules-that-bite-here)                                                                             |
| `@next/next/no-img-element` (from `eslint-config-next`)   | Everywhere                                                                                                                     | A plain `img`                                                                               | Two places turn it off for one line, each with the reason above it: a local preview of a picked file, and a receipt served by our own API |

Why these rules exist is in [D8](decisions.md). The lint rule covers only the files in
the table. Three files call `fetch` at HEAD: `src/lib/api/http-client.ts` (browser to our
API), `src/lib/api/giddh-client.ts` (server to Giddh) and `src/lib/pwa/save-pages.ts`
(fetches page shells so they open offline). Do not add a fourth.

### Naming

| Thing                          | Convention                                                                                | Example                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Files and folders              | kebab-case                                                                                | `claim-date-field.tsx`, `use-outbox-sync.ts`                  |
| Tests                          | Beside the file, with `.test` before the extension                                        | `src/lib/keyboard/focus-loop.test.ts`                         |
| Components                     | PascalCase function declarations, named exports                                           | `export function ClaimsList(...)`                             |
| Default exports                | Only where Next needs one: `page.tsx`, `layout.tsx`, `src/app/manifest.ts`                |                                                               |
| Props                          | A `type` named `<Component>Props` above the component                                     | `PageHeaderProps`                                             |
| Hooks                          | A name that starts with `use`, in the feature's `hooks.ts` or a file named after the hook | `useClaims`, `useHydrated`                                    |
| Browser API calls of a feature | One object in the feature's `api.ts`                                                      | `claimsApi`, `companiesApi`                                   |
| Constants                      | An upper snake case object with `as const`, and a type taken from it. No `enum`           | `CLAIM_STATUS` and `ClaimStatus` in `src/constants/claims.ts` |
| Types of data                  | Taken from the Zod schema with `z.infer`                                                  | `ClaimsFilters` in `src/features/claims/filters.ts`           |
| Messages inside a component    | `const text = messages.<section>`                                                         | `src/features/claims/components/receipts-field.tsx`           |

Imports are in three groups with a blank line between: packages, `@/` paths, then
relative paths. No lint rule checks the order. The shadcn files in `src/components/ui/`
keep the order they were generated with.

### File size

No rule limits file length. At HEAD the longest source file that is not a test is
`src/features/claims/components/new-claim-form.tsx` (321 lines), and most components are
under 150. When a file takes on a second job, split it: the claim form keeps its date
field, receipts, line items and account picker in their own files in the same folder.
Where a file goes is in [08-folder-structure.md](08-folder-structure.md).

## Component Conventions

**Server and client.**

- A file is a server component unless its first line is `"use client"`. No `page.tsx` or
  `layout.tsx` has that line. A page is a title and one screen component; the reason is
  in [docs/AGENTS.md](AGENTS.md) section 2.
- Add `"use client"` when the file uses a hook, an event handler or a browser API.
  Display-only pieces have no directive and work on both sides: `PageHeader`,
  `EmptyState`, `StatusBadge`, `ClaimRow`, `SpendingChart`.
- A module that must never reach the browser starts with `import "server-only"`:
  `src/config/env.ts`, `src/lib/auth/session.ts`, `src/lib/api/giddh-client.ts`,
  `src/lib/api/route-handler.ts` and each feature's `server.ts`. A unit test of such a
  module mocks it first: `vi.mock("server-only", () => ({}))`.
- `next.config.ts` sets `cacheComponents: true`. Anything read at request time sits
  inside `<Suspense>`: `useSearchParams` in
  `src/features/claims/components/claim-details.tsx`, and the widget settings on the
  sign-in page ([D11](decisions.md)).
- Page and layout props use Next's generated helpers, `PageProps` and `LayoutProps`, and
  `params` is a promise (`src/app/(app)/petty-cash/new/[type]/page.tsx`). The request
  guard is `src/proxy.ts`. This Next version differs from older ones: read
  `node_modules/next/dist/docs/` before using a Next API.

**Shape of a component.**

- Props are typed with a `type`, destructured in the signature, with defaults there.
- Element ids come from `useId`, joined with a suffix (`${id}-search`).
- A screen that needs the company and branch renders inside
  `src/features/companies/components/workspace-gate.tsx:WorkspaceGate` and receives them
  as `scope`.
- Extract a component when a part has its own state or its own job (`PickerBody`,
  `CameraView`), or when it is used twice. Put it in `src/components/shared/` only when
  two features use it.
- State is local `useState` first. Server data is TanStack Query. What is kept across a
  reload is in [11-state-management.md](11-state-management.md).

### React rules that bite here

The React Compiler itself is not switched on in `next.config.ts`. Its lint rules are:
`eslint-config-next` 16 loads the recommended set of `eslint-plugin-react-hooks` 7, where
`refs` and `set-state-in-effect` are errors. The code is shaped around them.

| What lint refuses                                                                                              | Pattern used instead                                                      | Where to copy it                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setting state in an effect to mirror something outside React (storage, connection, media query, another cache) | `useSyncExternalStore` with a subscribe function and a server value       | `src/lib/use-hydrated.ts:useHydrated`, `src/lib/pwa/use-online-status.ts:useOnlineStatus`, `src/lib/storage/use-stored.ts:useStored`, `src/features/preferences/theme.ts:useTheme`, `src/features/claims/create-hooks.ts:useCachedClaim` |
| Setting state in an effect to load a first value                                                               | A lazy `useState(() => ...)` that reads once                              | `src/features/claims/filters.ts:useClaimsFilters`, `SelectionList`, `usePeriod` (today's date)                                                                                                                                           |
| Setting state in an effect to reset when a prop changes                                                        | A `key` on the component, or mount the body only while it is needed       | `Claims` in `src/features/claims/components/claims-screen.tsx` is keyed by company and branch; `PickerBody` and `CameraView` exist only while their dialog is open                                                                       |
| Setting state in an effect to keep a computed value                                                            | Compute it during render                                                  | `visible` in `SelectionList` and `ClaimsList`                                                                                                                                                                                            |
| Reading or writing `ref.current` during render                                                                 | Touch refs only in effects and event handlers                             | `nextId` and `previews` in `src/features/claims/create-hooks.ts:useReceipts`                                                                                                                                                             |
| An effect that subscribes once but needs the latest state                                                      | `useEffectEvent` for the handler, an empty dependency list for the effect | `retry` in `useReceipts`                                                                                                                                                                                                                 |

Setting state later, from a promise or an event listener that an effect set up, is
fine (`CameraView` after `getUserMedia`).

> [!WARNING]
> The snapshot function of `useSyncExternalStore` must return the same value until
> something changes, or React renders forever. `src/lib/storage/use-stored.ts` keeps one
> parsed value per key for this, and `src/features/claims/outbox.ts` returns the constant
> `NONE` for "no claims". Never build a new array or object in a snapshot.

> [!WARNING]
> Next keeps a page you left mounted but hidden. An effect's clean-up is how the code
> learns the page was hidden: `NewClaimScreen` uses it to replace a saved or discarded
> form with an empty one ([D13](decisions.md)).

## Do / Don't

- **Do** follow [docs/AGENTS.md](AGENTS.md) first; its section 11 is the checklist.
- **Do** match the density and idiom of surrounding code.
- **Do** validate anything that crosses a boundary with a Zod schema: an API body, an
  answer from Giddh, a query param, a stored value. Use `.catch(default)` where an old or
  odd value should fall back instead of failing (`src/features/claims/filters.ts`).
- **Do** put numbers and limits in `src/config/app.ts:APP_CONFIG` and names in
  `src/constants/`, then import them.
- **Do** mark a promise you do not wait for with `void` (`void query.refetch()`).
- **Don't** import server-only code into client components.
- **Don't** add a second library for a concern already covered (charts, icons, animation).
- **Don't** hand-write a type that a Zod schema or a constant already gives.
- **Don't** turn a lint rule off without a comment above it that says why.

## Comments

- Every exported function, component and constant has a one-line `/** ... */` that says
  what it is for, in everyday words. Longer when there is a trap to explain.
- Inside a body, a `//` comment says **why**, never what. Example from `LogoutButton`:
  "The BFF clears cookies even if Giddh fails, so we always leave."
- A comment may name the decision or feature it serves: `(D15)`, `(Q8)`, `(F7)`. Those
  ids are in [decisions.md](decisions.md) and [discovery.md](discovery.md).
- In JSX, `{/* ... */}` explains a layout choice.
- No commented-out code and no to-do comments: `src/` has none. An open point goes to
  section 5 of [discovery.md](discovery.md).

## Recipes

Each recipe ends the same way: add the text to `src/messages/en.ts`, give every control
a test id, add a test ([19-testing.md](19-testing.md)), and update the doc that owns
what you added.

### Add a screen

1. Add the URL to `src/constants/routes.ts:ROUTES`. A signed-in page also goes into
   `OFFLINE_PAGES`, so it opens offline; a page for signed-out visitors into
   `PUBLIC_ROUTES`.
2. Create `page.tsx` under `src/app/(app)/`. Keep it a server component: export
   `metadata` with a title from `messages`, render `PageHeader` and one screen component.
   No data and no session check. Copy `src/app/(app)/companies/page.tsx`.
3. Write the screen in `src/features/<feature>/components/` with `"use client"`. Wrap it
   in `WorkspaceGate` if it needs the company, and each query in `QueryGate`.
4. List it in [05-navigation.md](05-navigation.md).

### Add a filter that survives a reload

Copy `src/features/claims/filters.ts`.

1. Add the param name to `src/constants/url-params.ts:URL_PARAM`.
2. Describe the filters with a Zod object, each field with `.catch(default)`.
3. Start the state from the address, then the remembered value, then the default:
   `useState(() => filtersFromUrl() ?? readStored(key, schema) ?? DEFAULTS)`.
4. Mirror it to the address in an effect with `src/lib/url-state.ts:writeUrlParams`,
   and write only values that differ from the default.
5. On each change also call `writeStored` with a key from
   `src/constants/storage-keys.ts:STORAGE_KEYS`.
6. Render the screen only in the browser (inside `WorkspaceGate`, or after
   `useHydrated`), because step 3 reads `window`.

For a search box alone, `SelectionList` shows the short form: `readUrlParam` in the lazy
state and `writeUrlParams` in an effect.

### Add a remembered preference

1. Add a key to `STORAGE_KEYS`. A key that starts with `device:` stays after log-out; a
   `user:` key is removed at log-out by `clearUserStorage` with no extra code.
2. Write a Zod schema for the value.
3. Read it with `src/lib/storage/use-stored.ts:useStored` (as the Google button does) when the screen must follow changes, or `readStored` to read once. Write with `writeStored`.
4. Offer it as a small object with `read` and `save`, like
   `src/features/claims/draft.ts:lastPaymentMode`.
5. Anything kept outside `localStorage` must be added to
   `src/features/auth/forget-user.ts:forgetUser`.

### Add a list with arrow-key support

```tsx
<ul aria-label={label} onKeyDown={rovingKeyDown("vertical")}>
  {items.map((item) => (
    <li key={item.uniqueName}>
      <button
        type="button"
        {...ROVING_ITEM}
        data-testid={TEST_IDS.selectionItem}
        className="flex min-h-touch w-full items-center px-4 py-3 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
      >
        {item.name}
      </button>
    </li>
  ))}
</ul>
```

Both helpers come from `src/lib/keyboard/roving.ts`. For a list where one row is chosen,
use `SelectionList` as it is. Details and the choice-group variants are in
[10-design-system.md](10-design-system.md#keyboard).

### Add a dialog

1. A yes/no question: use `src/components/shared/confirm-dialog.tsx:ConfirmDialog` with a
   trigger, a title, a description and a confirm label. Set `destructive` when work is
   lost.
2. Anything else: `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle` and
   `DialogDescription` from `src/components/ui/dialog.tsx`. Put a test id on
   `DialogContent`.
3. Keep `open` in the parent and pass `open` and `onOpenChange`. Put the body in its own
   component so it mounts fresh each time (`src/features/claims/components/account-picker.tsx`).
4. Do nothing for Tab or Esc. The focus loop and Radix already handle them.

### Add user-facing text

1. Add a key to the section of that screen in `src/messages/en.ts`.
2. Use it as `messages.<section>.<key>`. Values go in `{name}` placeholders, filled with
   `formatMessage`.
3. One and many are two keys. Text per status or type is a map keyed by the constant.
4. Follow the tone table in [10-design-system.md](10-design-system.md#voice--copy).

### Add a BFF route

The shape, the checks and the error format are in
[12-api-guidelines.md](12-api-guidelines.md). The order of work:

1. Giddh path in `src/constants/giddh-api.ts:GIDDH_API`. Never guess one.
2. Server function in the feature's `server.ts`, which calls `giddhRequest` and parses
   the answer with a Zod schema.
3. `route.ts` under `src/app/api/`, exporting `GET` or `POST` wrapped in
   `src/lib/api/route-handler.ts:withSession`. Check the body with `parseJsonBody` and the
   company with `assertWorkspace` or `workspaceFromQuery`.
4. URL in `src/constants/routes.ts:API_ROUTES`, browser call in the feature's `api.ts`.
5. Key in `src/constants/query-keys.ts:QUERY_KEYS`, hook in the feature's `hooks.ts`.
