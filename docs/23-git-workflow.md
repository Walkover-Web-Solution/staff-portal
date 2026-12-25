---
covers:
  - ".husky/**"
  - ".github/workflows/**"
  - "package.json"
  - ".gitignore"
verified_at: adac69e
verified_on: 2026-12-25
---

# 23 Git Workflow

This page records what the git history and the repo's config show: 26 commits, 8 merged pull requests, 12 branches, read on 2026-12-25. Where no rule is written down, it says so.

## Branching

- **Base branch:** `main`. Every change reaches it through a pull request.
- **Model:** short-lived branches off `main`, one per piece of work, merged back with a merge commit. No release or develop branches.
- **Name:** `<type>/<short-slug>`, lower case, words joined by hyphens.

| Type     | Used for                       | Branches seen                                                                                                                                                                     |
| -------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feat/`  | New behaviour                  | `feat/scaffold`, `feat/msg91-login`, `feat/msg91-widget-env`, `feat/direct-giddh-api`, `feat/companies-and-claims`, `feat/create-claim`, `feat/focus-loop` <!-- verify:ignore --> |
| `fix/`   | Repairing something that broke | `fix/sw-build-time`, `fix/e2e-sw-path` <!-- verify:ignore -->                                                                                                                     |
| `chore/` | Config and tooling             | `chore/embarko-deploy` <!-- verify:ignore -->                                                                                                                                     |
| `docs/`  | Documentation only             | `docs/agent-rules` <!-- verify:ignore -->                                                                                                                                         |

- A branch may start from another branch that is not merged yet when the work builds on it: `feat/create-claim` started from `feat/companies-and-claims`, and `docs/agent-rules` from `feat/focus-loop`. <!-- verify:ignore -->
- Merged branches are still on the remote; nothing in the history shows them being deleted.

## Commits

The history does **not** use conventional-commit prefixes. None of the 17 non-merge commits starts with `feat:` or `fix(scope):`. The type is in the branch name; the commit subject is a plain sentence.

| Part       | Style seen                                                                                                          | Example                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Subject    | Starts with a verb in the imperative (all but "Initial commit"), sentence case, no full stop, 73 characters at most | "Build the service worker at build time"                                                                                           |
| Body       | Plain sentences wrapped near 72 columns. Says what was wrong and why the change fixes it, not a list of files       | "LayoutProps comes from Next's generated route types, which a fresh CI checkout does not have yet, so typecheck failed on GitHub." |
| References | Decision and question numbers in brackets when the commit acts on one                                               | "(D16)", "(Q19)"                                                                                                                   |
| Trailer    | A `Co-Authored-By:` line on commits written with an AI agent. All 17 have one                                       | use the attribution line your session gives you                                                                                    |

- Most commits carry one concern. Commit `f1d261d` is the exception: it bundles all of D13 to D15, with a body that lists each part.
- Code, its tests and the matching entry in [decisions.md](decisions.md) or [discovery.md](discovery.md) go in the same commit (seen in `2d02787`, `5245e16`, `f1d261d`, `adac69e`).
- If `next dev` has rewritten the root `AGENTS.md`, commit that change with your work (the file itself says so).

### Pre-commit hook

`.husky/pre-commit` runs `npx lint-staged`. The hook is installed by the `prepare` script when you run `npm install`. The `lint-staged` block in `package.json` does this to staged files only:

| Files                 | Commands                                |
| --------------------- | --------------------------------------- |
| `*.{ts,tsx,mjs,mts}`  | `eslint --fix`, then `prettier --write` |
| `*.{json,md,css,yml}` | `prettier --write`                      |

> [!WARNING]
> The hook does not type-check and does not run tests. Run `npm run check` before you push; CI runs the same thing and fails the pull request otherwise.

Prettier also formats Markdown, and CI's `npm run format:check` covers `docs/` because `.prettierignore` does not leave it out. A doc committed without the hook (for example with `--no-verify`) can fail CI on formatting alone.

## Pull Requests

- One pull request per branch, into `main`. Eight so far, numbered 1 to 8.
- **Merged with a merge commit** on GitHub ("Merge pull request #N from ..."). All eight have two parents and keep the branch's own commits. No squash merges, no rebase merges.
- The title is a plain sentence like a commit subject, for example "Add Embarko deploy config".
- Sizes vary from one commit to the large `feat/create-claim`. Smaller is easier to review and to roll back; PR #7 had to be taken off the live site as a whole ([D16](decisions.md)).
- **Bringing a branch up to date:** merge `main` into the branch. Commit `37dd1a7` did this for `feat/create-claim`. No sign of a rebase onto `main` shows in the history, and every pushed work branch points at the same commit locally and on the remote.
- **Moving one fix to another branch:** cherry-pick it. "Generate route types before typecheck" exists as `1759dbf` and again as `aa5fdc0` for this reason.
- **Undoing merged work:** do not rewrite `main`. PR #7 stayed in history as `776e123`; the next pull request merged `main` in and kept its own files, with the reason written in the merge commit and in [D16](decisions.md).
- **Merging a pull request into `main` deploys it**, once CI passes on `main` ([D20](decisions.md)). Merge only what may go live now. See [20-deployment.md](20-deployment.md).

> [!TODO]
> No written rule about force-pushing or rebasing was found (looked in `README.md`, root `AGENTS.md`, `docs/decisions.md` and `.github/`). The history shows merge-only on shared branches, as listed above, but a force-push leaves no trace in history, so "nobody force-pushes" cannot be proven from the repo. Until the maintainer says otherwise: merge, never rebase or force-push a branch that is on the remote.

> [!TODO]
> There is no pull request template and no rule about what a description must contain (`.github/` holds only `.github/workflows/`). Needs the maintainer if one is wanted.

## Review

CI gates, from `.github/workflows/ci.yml`. Both jobs run on every pull request and on every push to `main`:

| Check   | What must pass                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------ |
| `check` | `npm run check` (typecheck, lint, format check, unit tests) and `npm run build`                        |
| `e2e`   | `npm run test:e2e`, the Playwright smoke tests on a production build. Starts only after `check` passes |

Job details are in [20-deployment.md](20-deployment.md); what the tests cover is in [19-testing.md](19-testing.md).

A green CI does not prove a change works against Giddh, because no test calls it. PR #7 passed review and merge and then broke sign-in on the live site ([D16](decisions.md)). Say in the pull request how a change to a Giddh call was checked.

> [!TODO]
> Not determinable from the repository: whether `main` is protected, whether the two CI jobs are required before merge, how many approvals a pull request needs, and who reviews what. Branch protection lives in GitHub's settings and there is no `CODEOWNERS` file. Needs the maintainer.
