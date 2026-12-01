# Railway Ticket Booking System

Demo full-stack railway ticket booking platform.

- **Frontend:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- **Backend:** Node.js + Express 5 + TypeScript
- **Database:** MongoDB (wiring lands in Phase 1)
- **Validation:** Zod · **Tests:** Vitest + Supertest · **Monorepo:** npm workspaces

> Engineering rules live in [`AGENTS.md`](./AGENTS.md) — authoritative for all development work.
> Specifications: [`docs/`](./docs/) (requirements, architecture, API, UI/UX).

## Repository layout

```
├── apps/
│   ├── api/                  Express + TypeScript API (tsx runtime)
│   │   ├── src/
│   │   │   ├── index.ts      entry — starts the server
│   │   │   ├── app.ts        buildApp(): middleware + routes (no listen; testable)
│   │   │   ├── config/       env.ts — Zod-validated env, fail fast
│   │   │   ├── middleware/   error envelope (404 + central error handler)
│   │   │   └── routes/       health.ts
│   │   └── tests/            Vitest + Supertest integration tests
│   └── web/                  Next.js App Router
│       ├── src/app/          layout.tsx, page.tsx, globals.css (Tailwind entry)
│       └── src/lib/          app constants (+ tests)
├── packages/
│   └── contracts/            @railway/contracts — shared error codes/constants (TS source)
├── docs/                     01-requirements · 02-architecture · 04-api · 05-ui-ux · adr/
├── AGENTS.md                 engineering rules & decision log (§11)
├── tsconfig.base.json        strict TypeScript shared by all workspaces
└── package.json              workspace root scripts
```

## Prerequisites

- Node.js ≥ 20.19 (developed on Node 24)
- npm ≥ 11 (workspaces)
- MongoDB — **not required yet** (Phase 1); no `.env` is needed to start today

## Getting started

```bash
npm install                 # install all workspaces
cp apps/api/.env.example apps/api/.env       # optional — defaults work out of the box
cp apps/web/.env.example apps/web/.env.local # optional
npm run dev                 # API on :8080 + web on :3000 (concurrently)
```

Open <http://localhost:3000>. Health check: <http://localhost:8080/health>.

## Commands

| Command                | What it does                                                      |
| ---------------------- | ----------------------------------------------------------------- |
| `npm install`          | Install dependencies for every workspace                          |
| `npm run dev`          | Run API (`tsx watch`, :8080) and web (`next dev`, :3000) together |
| `npm run build`        | Production web build (`next build`) + API typecheck               |
| `npm start`            | Run both apps in production mode (requires `npm run build` first) |
| `npm run typecheck`    | `tsc --noEmit` in every workspace (strict mode, AGENTS.md §3)     |
| `npm run lint`         | ESLint (flat config) in every workspace                           |
| `npm test`             | Vitest in every workspace (API tests use Supertest)               |
| `npm run format`       | Prettier write across the repo                                    |
| `npm run format:check` | Prettier check (no writes)                                        |
| `npm run check`        | **Full gate:** typecheck → lint → test → format:check             |

Run a single workspace: `npm run <script> -w apps/api` (e.g. `npm run test -w apps/api`).

## Environment variables

Examples live next to each app — copy them and adjust; real `.env*` files are git-ignored (AGENTS.md §9):

| File                    | Variables                                                                                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/api/.env.example` | `NODE_ENV`, `PORT` (8080), `CORS_ORIGINS` — required today; `MONGODB_URI` (Phase 1), `JWT_SECRET` (auth phase), `SSLCOMMERZ_*` (payments), `ALLOW_SEED` (demo guard) are documented and become required when their phase lands |
| `apps/web/.env.example` | `NEXT_PUBLIC_API_URL` (:8080), `NEXT_PUBLIC_APP_URL` (:3000)                                                                                                                                                                   |

All API env vars are validated with Zod at startup — the process exits with a clear message when invalid (AGENTS.md §9).

## Health check

```bash
curl http://localhost:8080/health
# {"status":"ok","service":"railway-api","environment":"development","uptimeSeconds":12,"timestamp":"..."}
```

Unversioned infrastructure endpoint (not part of the business API in `docs/04-api`). Errors anywhere else return the shared envelope: `{ "error": { "code", "message", "details"? } }`.

## Documentation map

| Doc                                          | Location                       |
| -------------------------------------------- | ------------------------------ |
| Engineering rules & open decisions           | `AGENTS.md` (§11 decision log) |
| Requirements (SRS)                           | `docs/01-requirements/`        |
| Architecture (incl. Mermaid diagrams)        | `docs/02-architecture/`        |
| API reference + `openapi.yaml` (OpenAPI 3.1) | `docs/04-api/`                 |
| UI/UX design system & wireframes             | `docs/05-ui-ux/`               |
| Architecture decision records                | `docs/adr/`                    |

> Note: `docs/03-database/` is pending — database design is scheduled for Phase 1.

## Status

Phase 0 complete: scaffold, tooling, health check, error envelope — no business features (AGENTS.md §10). Next: Phase 1 (catalog + search) per `docs/01-requirements/07-mvp-scope.md`.
