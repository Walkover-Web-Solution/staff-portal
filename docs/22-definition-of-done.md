---
covers:
  - "package.json"
  - ".github/workflows/ci.yml"
verified_at: adac69e
verified_on: 2026-12-25
---

# 22 Definition of Done

A change is "done" only when all of these are true:

- [ ] The checklist in section 11 of [docs/AGENTS.md](AGENTS.md) is answered with yes: theme,
      phone and wide layout, keyboard, state in the address, remembered state, the four
      screen states, text and constants, test ids.
- [ ] Code follows [09-coding-guidelines.md](09-coding-guidelines.md).
- [ ] Server/client boundaries respected: pages hold no private data, every new `/api`
      route checks the session, no secret or token reaches the browser
      ([13-security.md](13-security.md)).
- [ ] No Giddh endpoint, field or rule was guessed; gaps are open questions in
      [discovery.md](discovery.md).
- [ ] Failures are soft: loading, empty, error and offline states are handled
      ([18-error-handling.md](18-error-handling.md)), and a create is never retried by itself.
- [ ] Tests added or updated and passing ([19-testing.md](19-testing.md)).
- [ ] `npm run check` and `npm run build` pass. `npm run test:e2e` passes when the change
      touches sign-in, routing, the address, the manifest, the service worker or keyboard handling.
- [ ] The change was looked at in a browser: phone size and wide, light and dark, with
      the keyboard only.
- [ ] Docs updated in the same commit: the doc that owns what changed
      ([README.md](README.md)), and [decisions.md](decisions.md) when a choice was made.
- [ ] No new library added for an already-covered concern.
- [ ] PR is small and single-concern ([23-git-workflow.md](23-git-workflow.md)).
- [ ] Nothing was deployed without the owner's yes ([20-deployment.md](20-deployment.md)).
