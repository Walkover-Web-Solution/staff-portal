# Staff Portal

A web and PWA app where staff submit accounting entries for approval. V1 brings the Petty Cash mobile app to the web; V2 adds every voucher type as an approval request. Built with Next.js (App Router).

- For AI agents and new engineers, start here: [AGENTS.md](AGENTS.md), then the rules in [docs/AGENTS.md](docs/AGENTS.md) and the map in [docs/README.md](docs/README.md)
- Scope, parity matrix and open questions: [docs/discovery.md](docs/discovery.md)
- Decisions: [docs/decisions.md](docs/decisions.md)

## Setup

1. Use Node 24 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `SESSION_PASSWORD` to 32 or more random characters (`openssl rand -base64 32`). Sign-in also needs `MSG91_OTP_WIDGET_ID` and `MSG91_OTP_TOKEN_AUTH`; without them the page says sign-in is not set up. All variables: [docs/15-environment-setup.md](docs/15-environment-setup.md). `GOOGLE_CLIENT_ID` is optional: with it the sign-in page also shows "Continue with Google".
4. Run `npm run dev` and open http://localhost:3000.

The app talks only to the Giddh **test** API (`GIDDH_API_URL`, decision D1).

## Scripts

| Script              | What it does                                           |
| ------------------- | ------------------------------------------------------ |
| `npm run dev`       | Starts the dev server (the service worker is off)      |
| `npm run build`     | Production build, then builds the service worker       |
| `npm run start`     | Serves the production build (service worker on)        |
| `npm run typecheck` | Generates route types, then type-checks app and worker |
| `npm run lint`      | Runs ESLint, including the architecture rules (D8)     |
| `npm run format`    | Runs Prettier                                          |
| `npm test`          | Runs the Vitest unit and component tests               |
| `npm run test:e2e`  | Runs the Playwright tests against a production build   |
| `npm run check`     | Runs typecheck, lint, the format check and unit tests  |

Playwright needs its browsers once: `npx playwright install chromium`.

## Layout

```
src/
  app/           routes only: (auth)/, (app)/, api/ (BFF), offline/, sw.ts (built to public/sw.js)
  features/      one folder per feature: api.ts (service), hooks, components
  entries/       entry-type registry (V2-ready)
  components/    ui/ (shadcn primitives), shared/ (app-wide), providers/
  lib/           api/ (clients, errors, offline cache), auth/ (session), storage/, keyboard/, files/, pwa/, formatters/
  config/        env.ts (only reader of process.env), app.ts, brand.ts, otp-widget.ts
  constants/     routes, query keys, API paths, statuses, test ids
  messages/      all user-facing text
  types/
```

The full layout and where a new file goes: [docs/08-folder-structure.md](docs/08-folder-structure.md).

## How a request flows

Browser → `apiClient` (`lib/api/http-client.ts`) → BFF route in `app/api/*` wrapped in `withSession()` → `giddhRequest()` (`lib/api/giddh-client.ts`) → Giddh.

The Giddh session id stays in a sealed httpOnly cookie and never reaches the browser. Renewal follows decision D3.
