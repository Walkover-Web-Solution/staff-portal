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
> **Merging into `main` deploys** ([D20](decisions.md)). An agent never merges a pull request, starts the Deploy workflow or uploads to Embarko on its own: each needs the maintainer's yes for that one time. A yes given earlier does not carry over.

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
  M --> C3[CI again, on main]
  C3 --> D[Deploy workflow]
  D --> A[Package of the commit]
  A --> E[Embarko builds staff-portal]
  E --> L[staff.giddh.com]
```

### CI (`.github/workflows/ci.yml`)

Runs on every pull request and on every push to `main`. A newer run on the same ref cancels the older one. Node 24, `npm ci`. It has read-only access to the repo and no deploy step: the deploy is a second workflow that starts when this one passes on `main`.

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

### Deploy (automatic, on merge)

`.github/workflows/deploy.yml` puts `main` live by itself ([D20](decisions.md)). Embarko has no GitHub link of its own; its documented way is a workflow that calls its deploy API, and this is that workflow.

| Step | What happens                                                                                                                                                 | Where                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| 1    | A pull request is merged into `main`. CI runs again on `main`                                                                                                | `.github/workflows/ci.yml`                  |
| 2    | When that run passes, the Deploy workflow starts. A failed or cancelled CI run deploys nothing                                                               | `.github/workflows/deploy.yml`              |
| 3    | The script packages the commit with `git archive`: committed files only, without `.claude`, `.github`, `.husky`, `.mcp.json`, `docs`, `e2e` and any env file | `scripts/deploy-embarko.mjs:packageCommit`  |
| 4    | It stops if the package holds a file that looks secret, or if the commit is no longer the newest on `main`                                                   | `scripts/deploy-embarko.mjs`                |
| 5    | It reads what is live on Embarko and stops unless the workflow put that version live from a commit this one is built on ([D22](decisions.md))                | `scripts/live-version.mjs:checkLiveVersion` |
| 6    | It uploads the package to Embarko with the deploy key. Embarko installs, builds and starts the app                                                           | `scripts/deploy-embarko.mjs:upload`         |
| 7    | It asks Embarko every 10 seconds, for up to 15 minutes, until that deployment is live or has failed, then checks that the sign-in page answers               | `scripts/deploy-embarko.mjs:waitUntilLive`  |

- **Time.** About five to eight minutes from merge to live: CI on `main`, then Embarko's build, which took four to five minutes in the hand deploys of 2026-12-25.
- **Where to look.** The repository's Actions tab, workflow "Deploy". The run's summary says which commit went live as which Embarko version. Each deploy also shows under the `live` environment on GitHub.
- **If it fails**, the run is red and says why. The version that was live before keeps serving: Embarko switches only after a good build.
- **Two merges close together** deploy once, with the newer commit: CI cancels its older run on `main`, and the script refuses a commit that is not the newest.
- **The deploy note** on Embarko is the pull request's title and number, taken from the merge commit.
- **Deploy without a merge:** Actions → Deploy → "Run workflow" on `main`. It deploys the newest commit on `main` the same way. On any other branch the run does nothing. Leave the version field empty; it is only for the case below.
- **Try the packaging without uploading:** `node scripts/deploy-embarko.mjs --dry-run`.
- `embarko.json` holds the app's id under `appId` (commit `6e07535`). The script addresses the app by its name, `staff-portal`.

> [!WARNING]
> Do not upload from a laptop or from the Embarko dashboard. Such a version is not tied to a commit on `main`, so every deploy after it stops until its code is in git (next section). `.embarko-base`, which the hand deploys used, is still git-ignored and no longer read by anything. <!-- verify:ignore -->

### When the live version is not in git

The Deploy run is red and says "the live version, v…, was not deployed from git". Nothing was uploaded and the live site is unchanged. The live version may be the only copy of someone's work, so save it first:

1. Download that version's code from Embarko. A version brought back with a rollback has no code of its own: take the upload it came from, which has the same version label in the deployments list.
2. Put its files on a branch from `main`. The package leaves out `docs/`, `e2e/`, `.github/` and the rest of `LEFT_OUT` in `scripts/deploy-embarko.mjs`, so keep git's own copies of those. Open a pull request and merge it, as [D21](decisions.md) did.
3. That merge's own deploy stops too, because the upload is still live. Start it by hand: Actions → Deploy → "Run workflow" on `main`, with the live version's name, such as `v18`, in the field.

The field works only for the version that is live at that moment, and only for that run. Filling it in throws the live version away when its code is not in git, so it needs the maintainer's yes. A rollback to a version the workflow deployed is recognised and does not stop the next deploy.

**The deploy key.** The workflow reads the secret `EMBARKO_DEPLOY_TOKEN`. It is an Embarko key whose owner can edit the app `staff-portal`. Keep it as a secret of the environment `live` (GitHub → Settings → Environments → `live`), and set that environment's deployment branches to `main` only: then no workflow on another branch can read it. A repository-wide secret of the same name also works, but every branch's workflows can read it. Without the secret the Deploy run fails with "EMBARKO_DEPLOY_TOKEN is not set" and nothing is uploaded. Rules for the key: [13-security.md](13-security.md).

Set up on 2026-12-25 (read back from GitHub's API, names only): the environment `live` exists, its deployment branches are limited to `main`, and `EMBARKO_DEPLOY_TOKEN` is a secret of that environment. There is no repository-wide secret.

**To ask for a yes before each deploy** without giving up the automation: on GitHub, Settings → Environments → `live` → Required reviewers. The Deploy run then waits for a reviewer's approval. Not turned on (2026-12-25).

> [!TODO]
> Not determinable from the repository: the install, build and start commands Embarko runs and the Node version on the host. Needs the maintainer.

> [!TODO]
> No written check list for after a deploy exists in the repo. The workflow checks only that Embarko reports the version live and that the sign-in page answers. The one fuller live check on record is [discovery.md](discovery.md) section 11 (sign in, make a claim, see it in the Giddh panel). Whether that is expected after each deploy needs the maintainer.

## Config

- Settings are environment variables set on the host. They are not in the archive, because env files are left out of it (confirmed by the maintainer, 2026-12-25). Names, defaults and which are required: [15-environment-setup.md](15-environment-setup.md).
- The live app needs `SESSION_PASSWORD` and both MSG91 OTP variables. `GIDDH_API_URL` can stay unset: its code default is the Giddh test API, which is what the live site uses.
- They are read on the server when a request comes in, so changing one needs a restart of the app and not a rebuild ([D11](decisions.md)). CI still gives its build step a throwaway `SESSION_PASSWORD`; whether the build fails without one was not checked for this doc.
- Changing `SESSION_PASSWORD` signs everyone out: existing cookies no longer unseal, and `src/lib/auth/session.ts:readSession` treats that as no session.
- Response headers are set in `next.config.ts`: four security headers on every path, and no caching for `/sw.js` so browsers always check for a new worker. A content security policy is not set yet ([D9](decisions.md)).

> [!TODO]
> Not determinable from the repository: where on Embarko the variables are set, who can change them, and which optional ones are set on the live app. Needs the maintainer. Never write their values into the repo or a doc.

## Rollback

Put an earlier version back on Embarko, from its dashboard or its Rollback call (confirmed by the maintainer, 2026-12-25). It needs the maintainer's yes like any deploy. Starting an old workflow run again does not roll back: the script refuses a commit that is not the newest on `main`.

This has been done once. PR #7 was merged on 2026-12-21 and broke sign-in on the live site; on 2026-12-22 the live site went back to the version before it ([D16](decisions.md)).

What to know when rolling back:

- **The next merge puts `main` live again**, with the change that was rolled back still in it. Revert or fix that change on `main` first, in the pull request that is merged next.
- **Git is not rolled back with it.** After that rollback `main` still held PR #7. The next pull request merged `main` in and kept its own files (commit `37dd1a7`), so history was never rewritten. Follow the same pattern; see [23-git-workflow.md](23-git-workflow.md).
- **Browsers keep the newer app until they update.** The older version's `/sw.js` differs from the one browsers have, so installed apps see it as a new worker and offer "Update now". Nothing reloads by itself ([D7](decisions.md)).
- **Data on devices stays.** Saved lists, drafts and claims waiting to upload live in the browser ([11-state-management.md](11-state-management.md)). A rollback to a version that reads them differently is not tested.

> [!TODO]
> Not determinable from the repository: how many earlier versions Embarko keeps and for how long, whether a version's environment variables roll back with it, and who is told when a rollback happens. Needs the maintainer.
