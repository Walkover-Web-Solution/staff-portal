---
covers:
  - "src/**/*.test.ts"
  - "src/**/*.test.tsx"
  - "src/test/**"
  - "e2e/**"
  - "vitest.config.mts"
  - "vitest.setup.ts"
  - "playwright.config.ts"
  - "src/constants/test-ids.ts"
verified_at: adac69e
verified_on: 2026-12-25
---

# 19 Testing

## Strategy

Two kinds of automated test exist. Neither talks to Giddh or signs a person in.

| Level       | Where                                               | What it covers at this commit                                                                                                                                                                                                                                                                                                                                     |
| ----------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | `src/**/*.test.ts`, `scripts/live-version.test.mjs` | Zod schemas for claims and companies, date and date-range formatters, filters in the address, error mapping, reading Giddh's sign-in answer, how `giddhRequest` adds the branch ([D4](decisions.md)), the checked `localStorage` wrapper, the outbox of claims waiting to upload, the Tab loop, message placeholders, image type sniffing, the MSG91 token reader |
| Component   | `src/**/*.test.tsx`                                 | `ClaimsScreen`, `NewClaimScreen`, `SideMenu`, `PlannedPreview`, `SelectionList` and `PageHeader`, rendered in jsdom with the browser API client replaced by a mock                                                                                                                                                                                                |
| Smoke (e2e) | `e2e/smoke.spec.ts`                                 | A real production build in Chromium, signed out: redirects to sign-in, the sign-in button, `/api` routes answering 400 or 401 without a session, the manifest and `/sw.js`, a bad session cookie, the theme with no flash, the Tab loop                                                                                                                           |

32 test files under `src/`, one under `scripts/` and 11 smoke tests, each smoke test run on two Playwright projects.

### What is NOT covered

State this to the user when a change touches one of these; a green CI says nothing about them.

| Gap                                                    | Detail                                                                                                                                                                                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The real Giddh API                                     | No test calls it. `src/lib/api/giddh-client.test.ts` replaces `fetch`; CI's own comment says it never talks to Giddh. A change in Giddh's answers is found only by hand ([discovery.md](discovery.md) sections 8 and 11)                   |
| Signed-in journeys in a real browser                   | No smoke test signs in. Sign-in needs the MSG91 widget and a real OTP, or a real Google account; CI gives both placeholder ids. Claims list, new claim, receipts, offline save and sync are tested only in jsdom with a mocked `apiClient` |
| The `/api` route handlers                              | Two have a unit test: `src/app/api/auth/google-login/route.test.ts` and `src/app/api/claims/[claim]/route.test.ts`, with Giddh and the cookies mocked. For the others only their "no session" answers are smoke-tested                     |
| Session sealing and renewal                            | `src/lib/auth/session.ts` and `src/lib/auth/renew-session.ts` have no tests ([D3](decisions.md))                                                                                                                                           |
| Service worker behaviour                               | Only "it is served as JavaScript" is tested. Caching rules in `src/app/sw.ts`, the offline page and the update prompt are not                                                                                                              |
| Real IndexedDB                                         | Every test swaps `src/lib/storage/idb.ts` for an in-memory stand-in                                                                                                                                                                        |
| The browser runs named in [decisions.md](decisions.md) | D13 and D15 mention 40- and 53-step runs against a "stand-in Giddh server". Neither the script nor that server is in the repository                                                                                                        |
| Coverage numbers                                       | No coverage setting or threshold in `vitest.config.mts`                                                                                                                                                                                    |
| Accessibility scans, Lighthouse, a real iPhone         | None automated; D15 lists them as not checked                                                                                                                                                                                              |

> [!TODO]
> Not determinable from the repository: whether the stand-in Giddh server and the multi-step browser runs are meant to be added to the repo. Looked in `e2e/`, `scripts/` and `src/test/`. Needs the maintainer.

## Tooling

| Tool                                                                 | Config                 | Notes                                                                                                                                               |
| -------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitest                                                               | `vitest.config.mts`    | `jsdom` environment, includes `src/**/*.test.{ts,tsx}` and `scripts/**/*.test.mjs`, `css: false`, resolves the `@/` alias from `tsconfig.json`      |
| Testing Library (`@testing-library/react`, `user-event`, `jest-dom`) | `vitest.setup.ts`      | The setup file only adds the `jest-dom` matchers                                                                                                    |
| Playwright                                                           | `playwright.config.ts` | `testDir` is `e2e/`. Projects `mobile-chrome` (Pixel 7) and `desktop-chrome`. Its `webServer` runs `npm run build` and `npm run start` on port 3100 |

Versions are in [06-tech-stack.md](06-tech-stack.md).

## Conventions

- Test behavior, not implementation details. Test names are plain sentences about what a person sees, for example "says what is missing and does not save".
- **Where tests live.** A unit or component test sits beside its source as `<name>.test.ts` or `<name>.test.tsx`. Smoke tests go in `e2e/`, named like `e2e/smoke.spec.ts`. Shared test helpers go in `src/test/`.
- **Find elements by test id.** Use `TEST_IDS` from `src/constants/test-ids.ts`, in the component and in the test. Add the id there first; never type the string in two places ([D8](decisions.md)). Some ids are functions, such as `claimsFilter`.
- **Read text and routes from the source of truth.** Tests import `messages` for wording, and the smoke tests import `ROUTES`, `API_ROUTES`, `COOKIE` and `SERVICE_WORKER_URL`. Why: a hard-coded `/serwist/sw.js` broke CI on `main` when the worker moved (commit `42fa21d`). <!-- verify:ignore -->
- **Mock the browser API client, not `fetch`.** Component tests replace `@/lib/api` with `vi.hoisted` functions and answer by URL. In `src/features/claims/components/new-claim-form.test.tsx` a URL the test did not plan for throws, so a new request shows up as a failure; do the same in new tests.
- **The session is a mocked answer.** A signed-in person is whatever the mocked `get` returns for `/api/auth/session` (user and company). There is no session fixture file.
- **Mock the router.** `vi.mock("next/navigation")` returns a `useRouter` with `push` and `replace` spies; assert on `push`.
- **One `QueryClient` per render**, with `retry: false`, so a failed request fails at once and nothing leaks between tests.
- **Start clean.** Filters, drafts and the theme are remembered on the device, so `beforeEach` calls `window.localStorage.clear()` and `window.history.replaceState(null, "", "/")`, and `afterEach(cleanup)` unmounts. Outbox tests also call `outbox.clear()`. To imitate "tab closed and opened again", call `cleanup()` and render again without clearing storage.
- **IndexedDB stand-in.** jsdom has no IndexedDB. Mock `@/lib/storage/idb` with `src/test/memory-idb.ts:memoryIdb`, which has the same five methods.
- **Server-only modules.** Mock `server-only` with an empty module, mock `@/config/env` if the code reads env, then load the module with `await import(...)` after the mocks (see `src/lib/api/giddh-client.test.ts`).
- **Offline.** Set `navigator.onLine` with `Object.defineProperty` and put it back in a `finally` block.
- **Next keeps pages you leave mounted but hidden** (Cache Components, [D13](decisions.md)). An element can be in the DOM and not on screen. App code filters with `checkVisibility` (`src/lib/keyboard/focus-loop.ts`). jsdom has no layout, so `src/lib/keyboard/focus-loop.test.ts` replaces `Element.prototype.checkVisibility` and marks hidden parts with a `data-gone` attribute. In Playwright, assert with `toBeVisible()` and scope locators to the visible page. No smoke test moves between signed-in pages yet, so `e2e/` has no example of that scoping.
- **Smoke tests that depend on hydration retry.** The Tab loop test wraps its steps in `expect(...).toPass()` because the listener is attached after hydration.

> [!WARNING]
> Locally, Playwright reuses a server already listening on port 3100 (`reuseExistingServer` is on outside CI). If an old `npm run start`, or the `web-prod` entry of `.claude/launch.json`, is running there, the smoke tests run against that old build. Stop it first.

## Running Tests

```bash
npm test                                             # all unit and component tests, once
npm run test:watch                                   # watch mode
npx vitest run src/features/claims/outbox.test.ts    # one file

npx playwright install chromium                      # once per machine
npm run test:e2e                                     # builds, serves on :3100, runs both projects
npx playwright test --project=desktop-chrome         # one project

npm run check                                        # typecheck + lint + format check + unit tests
```

The smoke tests need `SESSION_PASSWORD` and both MSG91 variables set (for example in `.env.local`), or the sign-in button test fails. The Google button test runs only when `GOOGLE_CLIENT_ID` is set in the shell that starts Playwright, as CI does; otherwise it is skipped. Names are in [15-environment-setup.md](15-environment-setup.md).

CI runs `npm run check` and a build in its first job, then `npm run test:e2e` in its second, on every pull request and every push to `main`. The jobs are described in [20-deployment.md](20-deployment.md).

## What Must Be Tested Before Merge

See [22-definition-of-done.md](22-definition-of-done.md).

For this repo that means:

| Change                                         | Test to add or update                                                                                                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any change                                     | `npm run check` passes locally, and `npm run test:e2e` if you touched sign-in, routing, the address, the manifest, the service worker or keyboard handling |
| New logic (schema, formatter, mapper, storage) | A unit test file beside it                                                                                                                                 |
| New or changed screen                          | A component test with mocked `@/lib/api`, selecting by `TEST_IDS`                                                                                          |
| New `/api` route                               | Add its path to the "refuses calls without a session" list in `e2e/smoke.spec.ts`                                                                          |
| New page behind sign-in                        | Add it to the "need a sign-in" list in `e2e/smoke.spec.ts`                                                                                                 |
| Anything that changes a Giddh call             | Say in the PR that no automated test covers it, and how it was checked by hand                                                                             |

The last three rows are the pattern the existing tests follow, not a written rule found elsewhere in the repo.
