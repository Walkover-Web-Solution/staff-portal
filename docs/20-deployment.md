---
covers:
  - "embarko.json"
  - ".github/workflows/**"
  - "scripts/**"
  - "next.config.ts"
  - "package.json"
  - ".gitignore"
verified_at: adac69e
verified_on: 2026-12-25
---

# 20 Deployment

Some facts on this page are not in the repository. They are marked "confirmed by the maintainer, 2026-12-25". Everything else has a file or commit beside it.

> [!WARNING]
> An agent never deploys on its own. Every deploy needs the maintainer's yes for that deploy (confirmed by the maintainer, 2026-12-25). A yes given earlier does not carry over. CI does not deploy either.

## Environments

| Env                    | URL                       | Purpose                                                                                                                                                                                                                       |
| ---------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| dev                    | `http://localhost:3000`   | `npm run dev` on your machine. Service worker off                                                                                                                                                                             |
| local production build | `http://localhost:3100`   | `npm run build` then `npm run start`, as Playwright does it (`playwright.config.ts`). The only place to try the service worker before a deploy                                                                                |
| staging                | none                      | There is no staging or preview environment. One live environment exists (confirmed by the maintainer, 2026-12-25)                                                                                                             |
| production             | `https://staff.giddh.com` | The live app. Hosted on Embarko as the app `staff-portal`, also served at this address. It points at the Giddh **test** API, not Giddh production (confirmed by the maintainer, 2026-12-25; the reason is [D1](decisions.md)) |

Because the one live site talks to the test API, "live" here does not mean real accounting data. Moving to Giddh's production API is a separate decision ([D1](decisions.md)).

## Pipeline

```mermaid
flowchart LR
  B[Branch] --> PR[Pull request into main]
  PR --> C1[CI job: check]
  C1 --> C2[CI job: e2e]
  C2 --> M[Merge on GitHub]
  M --> Y{Maintainer says yes}
  Y --> A[Source archive]
  A --> E[Embarko app staff-portal]
  E --> L[staff.giddh.com]
```

### CI (`.github/workflows/ci.yml`)

Runs on every pull request and on every push to `main`. A newer run on the same ref cancels the older one. Node 24, `npm ci`. It has read-only access to the repo and no deploy step.

| Job     | Steps                                                                                                                                                                                               | Limit      |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `check` | `npm run check` (typecheck, lint, format check, unit tests), then `npm run build` with a throwaway `SESSION_PASSWORD`                                                                               | 15 minutes |
| `e2e`   | Runs only after `check` passes. Installs Chromium, then `npm run test:e2e` with a throwaway `SESSION_PASSWORD` and placeholder MSG91 values. On failure it uploads the Playwright report for 7 days | 20 minutes |

CI never calls Giddh. What the tests do and do not cover is in [19-testing.md](19-testing.md).

### Build

| Fact                                                                                                                         | Evidence                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Build command is `npm run build`, which is `next build && node scripts/build-sw.mjs`                                         | `package.json`                                                            |
| The second half writes `public/sw.js`. That file is git-ignored, so it exists only after a full build                        | `scripts/build-sw.mjs`, `.gitignore` <!-- verify:ignore -->               |
| Start command is `npm run start` (`next start`)                                                                              | `package.json`                                                            |
| The host caps memory at 256 MB. Bundling the worker inside the live server was stopped there, so it is bundled at build time | [D10](decisions.md), comment at the top of `scripts/build-sw.mjs`         |
| No Docker file, no container config, no other host's config in the repo                                                      | looked for `Dockerfile`, `vercel.json`, `Procfile` <!-- verify:ignore --> |

> [!WARNING]
> A host that runs `next build` alone ships without a service worker, or with a stale one: install, offline pages and the update prompt break while every page still loads. Always build through `npm run build`.

### Deploy (manual)

Confirmed by the maintainer, 2026-12-25:

1. The maintainer says yes to this deploy.
2. A source archive is made **without** `node_modules`, any env file (`.env.local` and the like), or `docs/`.
3. The archive is uploaded to Embarko with a deploy key. The key is kept outside the repository.

From the repo:

- `embarko.json` holds the app's id under `appId`, so a redeploy reaches the same app even if the app is renamed (commit `6e07535`).
- `.embarko-base` records which live version a checkout was deployed from. It is per machine and git-ignored. Do not commit it. <!-- verify:ignore -->

> [!TODO]
> Not determinable from the repository: the exact tool or command that makes and uploads the archive (no deploy script in `scripts/` or `package.json`), the install, build and start commands Embarko runs, the Node version on the host, and which branch or commit a deploy is taken from. `main` and the live site have differed before ([D16](decisions.md)). Needs the maintainer.

> [!TODO]
> No written check list for after a deploy exists in the repo. The one live check on record is [discovery.md](discovery.md) section 11 (sign in, make a claim, see it in the Giddh panel). Whether that is the expected check after each deploy needs the maintainer.

## Config

- Settings are environment variables set on the host. They are not in the archive, because env files are left out of it (confirmed by the maintainer, 2026-12-25). Names, defaults and which are required: [15-environment-setup.md](15-environment-setup.md).
- The live app needs `SESSION_PASSWORD` and both MSG91 OTP variables. `GIDDH_API_URL` can stay unset: its code default is the Giddh test API, which is what the live site uses.
- They are read on the server when a request comes in, so changing one needs a restart of the app and not a rebuild ([D11](decisions.md)). CI still gives its build step a throwaway `SESSION_PASSWORD`; whether the build fails without one was not checked for this doc.
- Changing `SESSION_PASSWORD` signs everyone out: existing cookies no longer unseal, and `src/lib/auth/session.ts:readSession` treats that as no session.
- Response headers are set in `next.config.ts`: four security headers on every path, and no caching for `/sw.js` so browsers always check for a new worker. A content security policy is not set yet ([D9](decisions.md)).

> [!TODO]
> Not determinable from the repository: where on Embarko the variables are set, who can change them, and which optional ones are set on the live app. Needs the maintainer. Never write their values into the repo or a doc.

## Rollback

Redeploy an earlier version on Embarko (confirmed by the maintainer, 2026-12-25). It needs the maintainer's yes like any deploy.

This has been done once. PR #7 was merged on 2026-12-21 and broke sign-in on the live site; on 2026-12-22 the live site went back to the version before it ([D16](decisions.md)).

What to know when rolling back:

- **Git is not rolled back with it.** After that rollback `main` still held PR #7. The next pull request merged `main` in and kept its own files (commit `37dd1a7`), so history was never rewritten. Follow the same pattern; see [23-git-workflow.md](23-git-workflow.md).
- **Browsers keep the newer app until they update.** The older version's `/sw.js` differs from the one browsers have, so installed apps see it as a new worker and offer "Update now". Nothing reloads by itself ([D7](decisions.md)).
- **Data on devices stays.** Saved lists, drafts and claims waiting to upload live in the browser ([11-state-management.md](11-state-management.md)). A rollback to a version that reads them differently is not tested.

> [!TODO]
> Not determinable from the repository: how many earlier versions Embarko keeps and for how long, whether a version's environment variables roll back with it, and who is told when a rollback happens. Needs the maintainer.
