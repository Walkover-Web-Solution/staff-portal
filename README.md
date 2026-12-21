# Staff Portal

A web and PWA app where staff submit accounting entries for approval. V1 brings the Petty Cash mobile app to the web; V2 adds every voucher type as an approval request. Built with Next.js (App Router).

- Scope, parity matrix and open questions: [docs/discovery.md](docs/discovery.md)
- Decisions: [docs/decisions.md](docs/decisions.md)

## Setup

1. Use Node 24 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the MSG91 widget values.
4. Run `npm run dev` and open http://localhost:3000.

The app talks only to the Giddh **test** API (`GIDDH_API_URL`, decision D1).

## Scripts

| Script              | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run dev`       | Starts the dev server (the service worker is off)     |
| `npm run build`     | Production build                                      |
| `npm run start`     | Serves the production build (service worker on)       |
| `npm run typecheck` | Type-checks the app and the service worker            |
| `npm run lint`      | Runs ESLint, including the architecture rules (D8)    |
| `npm run format`    | Runs Prettier                                         |
| `npm test`          | Runs the Vitest unit and component tests              |
| `npm run test:e2e`  | Runs the Playwright tests against a production build  |
| `npm run check`     | Runs typecheck, lint, the format check and unit tests |

Playwright needs its browsers once: `npx playwright install chromium`.

## Layout

```
src/
  app/           routes only: (auth)/, (app)/, offline/, sw.ts (built to public/sw.js)
  features/      one folder per feature: api.ts (service), hooks, components
  entries/       entry-type registry (V2-ready)
  components/    ui/ (shadcn primitives), shared/ (app-wide), providers/
  lib/           api/ (clients, errors), auth/ (session), pwa/, formatters/
  config/        env.ts (only reader of process.env), app.ts, brand.ts
  constants/     routes, query keys, API paths, statuses, test ids
  messages/      all user-facing text
  types/
```

## How a request flows

Component → feature hook (for example `useAuthApi()`) → `createGiddhClient()` (`lib/api/giddh-client.ts`) → Giddh API, straight from the browser (decision D12).

The Giddh host comes from env through `getClientConfig()` on the server. The session is kept in `localStorage`, `SessionGate` guards signed-in pages, and renewal follows decision D3.
