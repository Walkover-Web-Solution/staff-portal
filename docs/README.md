---
verified_at: adac69e
verified_on: 2026-12-25
---

# Docs index

Written for AI coding agents and new engineers. Every claim was checked against the code
at the commit named in each doc's header. Start at the repo-root `AGENTS.md`, then read [docs/AGENTS.md](AGENTS.md)
in this folder: it holds the rules every change must follow.

Each fact has one home. If you change what a doc describes, change that doc in the same
commit.

| Doc                                                                                  | Read it when                                   | It owns                                                                                                      |
| ------------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [docs/AGENTS.md](AGENTS.md)                                                          | Before any change                              | The rules: theme, keyboard, state in the address, storage, offline, text, constants, the checklist           |
| [00-project-overview.md](00-project-overview.md)                                     | First visit                                    | What the product is and its phase                                                                            |
| [01-product-vision.md](01-product-vision.md)                                         | Judging whether a request fits                 | Purpose, principles, non-goals, changed direction                                                            |
| [ARCHITECTURE.md](ARCHITECTURE.md)                                                   | Before any change                              | Layers, entry points, rendering, data flow, the service worker                                               |
| [04-user-journeys.md](04-user-journeys.md)                                           | Changing a flow                                | Each journey: screens, state, API calls, failures                                                            |
| [05-navigation.md](05-navigation.md)                                                 | Adding a page or a link                        | Routes, query params, deep links                                                                             |
| [06-tech-stack.md](06-tech-stack.md)                                                 | Adding or upgrading a library                  | One library per concern, versions                                                                            |
| [08-folder-structure.md](08-folder-structure.md)                                     | Creating a file                                | Where each kind of file goes                                                                                 |
| [09-coding-guidelines.md](09-coding-guidelines.md)                                   | Writing code                                   | Style, lint rules, step-by-step recipes                                                                      |
| [10-design-system.md](10-design-system.md)                                           | Touching a screen                              | Tokens, themes, components, keyboard, accessibility, copy                                                    |
| [11-state-management.md](11-state-management.md)                                     | Adding state or storage                        | Who owns which state, where it is stored, when it is cleared                                                 |
| [12-api-guidelines.md](12-api-guidelines.md)                                         | Adding or changing an `/api` route             | Our routes, schemas, response and error shape                                                                |
| [13-security.md](13-security.md)                                                     | Touching sign-in, cookies, uploads or storage  | Access control, secrets, what may be stored                                                                  |
| [15-environment-setup.md](15-environment-setup.md)                                   | Running the app                                | Setup, commands, environment variables                                                                       |
| [18-error-handling.md](18-error-handling.md)                                         | Handling a failure                             | Error types, session end, offline states                                                                     |
| [19-testing.md](19-testing.md)                                                       | Writing or running tests                       | Tools, conventions, what CI runs                                                                             |
| [20-deployment.md](20-deployment.md)                                                 | Before a deploy                                | Hosting, pipeline, rollback                                                                                  |
| [22-definition-of-done.md](22-definition-of-done.md)                                 | Before saying "done"                           | The final checklist                                                                                          |
| [23-git-workflow.md](23-git-workflow.md)                                             | Branching, committing, opening a PR            | Branches, commits, PR checks                                                                                 |
| [current-infrastructure/giddh-api.md](current-infrastructure/giddh-api.md)           | Calling Giddh                                  | Endpoints we use and how they really behave                                                                  |
| [current-infrastructure/msg91-otp.md](current-infrastructure/msg91-otp.md)           | Touching sign-in                               | The OTP widget                                                                                               |
| [current-infrastructure/google-sign-in.md](current-infrastructure/google-sign-in.md) | Touching sign-in                               | Google sign-in and the remembered account                                                                    |
| [decisions.md](decisions.md)                                                         | Asking "why is it like this?"                  | Numbered decisions with reasons; the last entry corrects earlier ones                                        |
| [discovery.md](discovery.md)                                                         | Asking "what does the mobile app or Giddh do?" | Scope, parity matrix, live test results, **open questions (section 5)**, findings not yet fixed (section 12) |

`plans/` and `brainstorms/` hold only a template each. Copy it when a change needs a
written plan or a requirements note.

## Not written, and why

- Business goals, personas, roadmap: only the product owner can write these.
- Analytics, feature flags: the app has none.
- Performance budgets: none are set. Caching is described in [ARCHITECTURE.md](ARCHITECTURE.md).
- One doc per module, component or API domain: the code is about 8,500 lines, so
  [ARCHITECTURE.md](ARCHITECTURE.md), [10-design-system.md](10-design-system.md) and
  [12-api-guidelines.md](12-api-guidelines.md) hold them.

## Needs a human

- Success measures and "why now" — [01-product-vision.md](01-product-vision.md)
- Open product and API questions (Q6, Q7, Q8, Q16, Q21, Q22 and others) — section 5 of [discovery.md](discovery.md)
