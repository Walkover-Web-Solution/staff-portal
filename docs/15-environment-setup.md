---
covers:
  - "package.json"
  - ".env.example"
  - "src/config/env.ts"
  - "src/config/otp-widget.ts"
  - "scripts/**"
  - "tsconfig*.json"
  - ".husky/**"
verified_at: adac69e
verified_on: 2026-12-25
---

# 15 Environment Setup

## Prerequisites

| Need                    | Version                      | Evidence                                                                           |
| ----------------------- | ---------------------------- | ---------------------------------------------------------------------------------- |
| Node.js                 | 24 or newer                  | `engines.node` in `package.json`, `node-version: 24` in `.github/workflows/ci.yml` |
| npm                     | the one shipped with Node 24 | `package-lock.json` is the only lockfile; CI runs `npm ci`                         |
| Chromium for Playwright | installed once per machine   | only for `npm run test:e2e`, see [19-testing.md](19-testing.md)                    |

No database, Docker or other local service is needed. The app's only backend is the Giddh test API, reached over the internet ([D1](decisions.md)).

There is no `.nvmrc` or `.node-version` file; pick Node 24 yourself. <!-- verify:ignore -->

## Install & Run

```bash
npm install                 # also runs "prepare" (husky), which installs the pre-commit hook
cp .env.example .env.local  # then set SESSION_PASSWORD (see below)
npm run dev                 # http://localhost:3000, service worker off
```

To make a value for `SESSION_PASSWORD`: `openssl rand -base64 32`.

All scripts, copied from `package.json`:

| Command                | Runs                                                                        | Use it to                                                   |
| ---------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`          | `next dev`                                                                  | develop on port 3000                                        |
| `npm run build`        | `next build && node scripts/build-sw.mjs`                                   | make the production build and then the service worker       |
| `npm run start`        | `next start`                                                                | serve the production build (service worker on)              |
| `npm run lint`         | `eslint`                                                                    | lint, including the architecture rules ([D8](decisions.md)) |
| `npm run typecheck`    | `next typegen && tsc --noEmit && tsc --noEmit -p tsconfig.sw.json`          | type-check the app, then the service worker                 |
| `npm run format`       | `prettier --write .`                                                        | format every file                                           |
| `npm run format:check` | `prettier --check .`                                                        | check formatting without writing                            |
| `npm test`             | `vitest run`                                                                | run unit and component tests once                           |
| `npm run test:watch`   | `vitest`                                                                    | run them in watch mode                                      |
| `npm run test:e2e`     | `playwright test`                                                           | build, start on port 3100 and run the smoke tests           |
| `npm run check`        | `npm run typecheck && npm run lint && npm run format:check && npm run test` | run everything CI's first job runs, before you push         |

## Environment Variables

`src/config/env.ts:getServerEnv` is the only reader of app settings. ESLint blocks `process.env` everywhere else ([D8](decisions.md)), so a new variable is added to `serverEnvSchema` there, to `.env.example`, and to this table.

| Var                    | Required                   | Purpose                                                                                                                                                                                                          | Code default                | Reaches the browser                                   |
| ---------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------- |
| `SESSION_PASSWORD`     | yes, 32 characters or more | Seals the session cookie (`src/lib/auth/session.ts`) and the pending two-factor cookie (`src/lib/auth/pending-two-factor.ts`)                                                                                    | none                        | no                                                    |
| `GIDDH_API_URL`        | no                         | Giddh API host our `/api` routes call (`src/lib/api/giddh-client.ts:giddhBaseUrl`)                                                                                                                               | `https://apitest.giddh.com` | no                                                    |
| `GIDDH_API_URL_UK`     | no                         | Host for sessions whose region is UK. Empty: UK sessions use `GIDDH_API_URL`                                                                                                                                     | empty                       | no                                                    |
| `MSG91_OTP_WIDGET_ID`  | no, but sign-in needs it   | MSG91 OTP widget id (`src/config/otp-widget.ts:getOtpWidgetConfig`)                                                                                                                                              | none                        | yes, by design: the widget starts in the browser      |
| `MSG91_OTP_TOKEN_AUTH` | no, but sign-in needs it   | MSG91 widget token, used with the id above                                                                                                                                                                       | none                        | yes, by design                                        |
| `GOOGLE_CLIENT_ID`     | no                         | Google OAuth client id for "Continue with Google" (`src/config/google.ts:getGoogleClientId`). Its allowed JavaScript origins must list this site ([google-sign-in.md](current-infrastructure/google-sign-in.md)) | none                        | yes, by design: Google's script starts in the browser |
| `MSG91_CHAT_WIDGET_ID` | no                         | Declared in the schema; nothing reads it at this commit (chat is left out, [D13](decisions.md))                                                                                                                  | none                        | no                                                    |
| `NODE_ENV`             | set by Next, do not set it | `production` makes cookies `Secure` and turns the service worker on (`src/config/env.ts:IS_PRODUCTION`)                                                                                                          | `development`               | only as its effect                                    |
| `CI`                   | no                         | Read only by `playwright.config.ts`: retries, reporter, no reuse of a running server                                                                                                                             | unset                       | no                                                    |
| `EMBARKO_DEPLOY_TOKEN` | not on your machine        | Not an app setting. The Embarko deploy key, kept only as a GitHub secret and read by `scripts/deploy-embarko.mjs` in the Deploy workflow ([20-deployment.md](20-deployment.md)). Never put it in an env file     |
| `REPLACE_LIVE_VERSION` | not on your machine        | Not an app setting. The version field of a Deploy run started by hand, read by `scripts/deploy-embarko.mjs` ([20-deployment.md](20-deployment.md))                                                               | empty                       | no                                                    |

Copy `.env.example` → `.env.local` and fill in. Never commit real secrets.

- `.env.example` lists the seven app variables above (all except `NODE_ENV`, `CI`, `EMBARKO_DEPLOY_TOKEN` and `REPLACE_LIVE_VERSION`). Only `GIDDH_API_URL` has a value in it; the rest are empty.
- `.gitignore` ignores every `.env*` file except `.env.example`.
- No variable uses the `NEXT_PUBLIC_` prefix. The two MSG91 values reach the browser as props from a server component, read per request ([D11](decisions.md)). <!-- verify:ignore -->

> [!WARNING]
> `getServerEnv` checks the whole schema on its first call and keeps the result for the life of the process. A missing or short `SESSION_PASSWORD` therefore breaks every caller at request time, the sign-in page included, not only the session code. After changing a value, restart the server.

> [!TODO]
> The values set on the live host cannot be read from the repository (only names are in `.env.example`). Which of the optional variables are set there needs the maintainer. See [20-deployment.md](20-deployment.md).

## Notes

What works without which variable:

| Missing                                         | Effect                                                                                                                                   |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `SESSION_PASSWORD`                              | Nothing that touches the server works. Schema validation throws on first use                                                             |
| `MSG91_OTP_WIDGET_ID` or `MSG91_OTP_TOKEN_AUTH` | The sign-in page shows the "not set up" message (`loginNotConfigured` in `src/messages/en.ts`) instead of the button. Nobody can sign in |
| `GIDDH_API_URL`                                 | The Giddh test API is used                                                                                                               |
| `GIDDH_API_URL_UK`                              | UK-region sessions call the default host                                                                                                 |
| `GOOGLE_CLIENT_ID`                              | The sign-in page shows no Google button. Sign-in by OTP still works                                                                      |
| `MSG91_CHAT_WIDGET_ID`                          | No effect today                                                                                                                          |

Things that surprise people here:

- **The service worker is off in `npm run dev`.** `src/app/layout.tsx` passes `pwaDisabled` when `IS_PRODUCTION` is false, so stale caches never hide code changes (`src/components/providers/pwa-provider.tsx:PwaProvider`). To test offline behaviour, use `npm run build` then `npm run start`.
- **The service worker is built after `next build`, not by it.** `scripts/build-sw.mjs` bundles `src/app/sw.ts` with `esbuild-wasm` and writes `public/sw.js`, which is git-ignored. Running `next build` alone leaves no worker, or an old one. Why: building it on first request failed under the host's memory cap ([D10](decisions.md)). <!-- verify:ignore -->
- **`npm run typecheck` runs `next typegen` first.** Route types such as `LayoutProps` are generated; plain `tsc --noEmit` fails on a clean checkout without them. The service worker has its own `tsconfig.sw.json` (webworker types) because `tsconfig.json` excludes `src/app/sw.ts`.
- **`next dev` rewrites the root `AGENTS.md`.** The Next.js block in it is re-added on every run. Commit it with your work instead of removing it from the diff (the file itself says so).
- **Playwright needs its browser once:** `npx playwright install chromium`.
- **Ports.** Dev uses 3000. Playwright builds and serves on 3100 (`playwright.config.ts`). `.claude/launch.json` has the same two as `web-dev` and `web-prod`.
- **`esbuild-wasm`, not native esbuild.** Native esbuild needs an npm install script, which is not approved ([D9](decisions.md)).
- **`.mcp.json`** registers the `giddh_dev` documentation server for coding agents. The app does not use it at run time.
- **The comment in `.env.example` about `GIDDH_API_URL_UK`** says leaving it empty hides the UK option. No screen offers a region choice at this commit; the region comes from Giddh's sign-in answer (`src/constants/regions.ts:toRegion`), and an empty value only changes which host is called.
