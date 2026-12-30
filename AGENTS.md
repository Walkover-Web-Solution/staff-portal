# Staff Portal

A web app, installable as a PWA, where staff file petty cash claims (expense or income,
with receipt photos) for approval in Giddh. It is the web version of the Giddh Petty Cash
mobile app. Next.js App Router; the browser talks only to our own `/api` routes, and
those call the Giddh **test** API.

## Commands

| Task                                                   | Command                           |
| ------------------------------------------------------ | --------------------------------- |
| Install dependencies                                   | `npm install`                     |
| Run dev server                                         | `npm run dev`                     |
| Build for production                                   | `npm run build`                   |
| Type check                                             | `npm run typecheck`               |
| Lint / format                                          | `npm run lint` / `npm run format` |
| Run unit and component tests                           | `npm test`                        |
| Run browser tests                                      | `npm run test:e2e`                |
| Typecheck, lint, format check and unit tests in one go | `npm run check`                   |
| Preview production build                               | `npm run start`                   |

Setup and environment variables: [docs/15-environment-setup.md](docs/15-environment-setup.md).

## Reading Order Before You Change Code

1. **The rules every change must follow:** [docs/AGENTS.md](docs/AGENTS.md). Read all of it. Its section 11 is the checklist you finish with.
2. **Purpose and boundaries:** [docs/01-product-vision.md](docs/01-product-vision.md). Judge the request against it before you build.
3. **Mental model and data flow:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
4. **The journey you are touching:** [docs/04-user-journeys.md](docs/04-user-journeys.md) and [docs/05-navigation.md](docs/05-navigation.md).
5. **Screens:** [docs/10-design-system.md](docs/10-design-system.md). **State:** [docs/11-state-management.md](docs/11-state-management.md).
6. **Contracts:** [docs/12-api-guidelines.md](docs/12-api-guidelines.md) and [docs/current-infrastructure/giddh-api.md](docs/current-infrastructure/giddh-api.md).
7. **Why it is like this:** [docs/decisions.md](docs/decisions.md). **What is still unknown:** sections 5 and 12 of [docs/discovery.md](docs/discovery.md).

The full map is [docs/README.md](docs/README.md). Read only what your task needs after step 3.

## Project Rules & Boundaries

The short version. The full text, with the helper to use for each, is in [docs/AGENTS.md](docs/AGENTS.md).

1. **Never guess Giddh.** No invented endpoint, field, validation or permission. A gap is an open question in `docs/discovery.md`. No fake endpoints or data.
2. **V1 is parity with the mobile app**, plus the extras the owner approved (camera, offline, themes, install, keyboard: see the vision doc). Anything more is a change of direction: say so and record it first.
3. **Test API only.** Never point the app at Giddh production (D1).
4. **The browser calls only our `/api` routes.** Pages and components never call `fetch`; ESLint blocks it (D8, D16).
5. **Tokens live only in the httpOnly cookie.** Never in storage, the address or the client bundle.
6. **Pages are plain shells.** No private data and no server redirect in a page; every `/api` data route checks the session (D15).
7. **Every screen works in light and dark.** Token classes only, never a colour value.
8. **Everything works with the keyboard.** Real controls, arrow keys in lists through `src/lib/keyboard/roving.ts`, shared dialogs only, no second focus trap (D17).
9. **Filters, search and selection live in the address** through `src/lib/url-state.ts`, with names from `src/constants/url-params.ts`.
10. **Storage only through the wrappers** in `src/lib/storage/`, with keys from `src/constants/storage-keys.ts`. What you store must be removed at log-out.
11. **Every screen has loading, empty, error and offline states**, shown with the shared components. A new signed-in page is added to `OFFLINE_PAGES` so it opens offline.
12. **A create is never retried by itself.** A retry can make the claim twice.
13. **No text, route, key or number inline.** Text from `src/messages/`, the rest from `src/constants/` and `src/config/`. Env only in `src/config/env.ts`.
14. **Phone first, one main action per screen**, a test id on every control, a test with every change.
15. **Docs change with the code**, in the same commit.

## Where Things Are

- `src/app/` — routes only: sign-in pages, signed-in pages, `src/app/api/` (our server routes), the offline page and `src/app/sw.ts`.
- `src/features/` — one folder per feature: its API service, hooks, schemas and components.
- `src/components/` — `src/components/ui/` primitives, `src/components/shared/` app-wide pieces, `src/components/providers/`.
- `src/lib/` — `src/lib/api/` (clients, errors, offline cache), `src/lib/auth/` (session), `src/lib/storage/`, `src/lib/keyboard/`, `src/lib/pwa/`, `src/lib/formatters/`.
- `src/constants/`, `src/config/`, `src/messages/` — every route, key, number and word.
- `e2e/` — Playwright smoke tests. Unit tests sit beside the code they test, with a .test suffix.
- `docs/` — this knowledge. Layout rules: [docs/08-folder-structure.md](docs/08-folder-structure.md).

## PR & Deployment Flow

- **Branching:** `feat/<name>`, `fix/<name>`, `chore/<name>` or `docs/<name>` from `main`. Never commit to `main`.
- **Before a PR:** `npm run check` and `npm run build` pass; `npm run test:e2e` when the change touches sign-in, routing, the address, the manifest, the service worker or keyboard handling.
- **Pipeline:** PR into `main` → CI (`.github/workflows/ci.yml`: checks, build, Playwright) → merge → CI on `main` → `.github/workflows/deploy.yml` puts `main` live.
- **Deploy:** automatic. **Merging into `main` is the deploy** (D20): there is one live environment and no staging. So a merge needs the owner's yes each time, as a deploy did before. The deploy stops by itself when the live version did not come from git (D22). Details: [docs/20-deployment.md](docs/20-deployment.md).
- Commit, push and merge only when asked. Never start the Deploy workflow or upload to Embarko yourself unless the owner asks. Never force-push or rebase a shared branch.

## Verification & Knowledge Maintenance Expectations

- **Check your own work in a browser:** phone size and wide, light and dark, keyboard only. Do not ask the owner to test what you can test.
- **Keep what exists working:** routes, saved preferences, offline data, permissions and the look of screens you did not mean to change.
- **Remove code only with evidence** that nothing registers, imports, routes to or styles it. If unsure, keep it and ask.
- **Finish with the checklists:** section 11 of [docs/AGENTS.md](docs/AGENTS.md) and [docs/22-definition-of-done.md](docs/22-definition-of-done.md).
- **Report honestly:** say what you ran, what passed, and what you could not check.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
