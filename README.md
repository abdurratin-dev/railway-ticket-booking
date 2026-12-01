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
│   └── web/                  Next.js App Router (UI, mock data only)
│       ├── src/app/          routes: / · /search · /trains/[trainId] ·
│       │                     /bookings/{seats,passengers,summary,[pnr]} ·
│       │                     /login · /register · /account(/bookings) ·
│       │                     /admin · /staff/verify
│       ├── src/features/      search · booking · auth · account · admin · staff
│       ├── src/components/    ui/ primitives + layout/ (header, footer)
│       ├── src/lib/           format, session, booking-flow, mock API, stores
│       └── src/test/          vitest setup (jsdom + Testing Library)
├── packages/
│   └── contracts/            @railway/contracts — shared DTOs/Zod schemas (TS source)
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

## Frontend status & demo data

The web app is a complete, responsive UI with **client-side mock data only** — no Next.js API
routes pretend to be the Express backend (the real API is a later phase):

- **Booking flow:** search → results → train details → seats → passengers → pay → e-ticket, plus
  cancellation with a refund estimate.
- **Auth:** `/login` and `/register` (browser-local session in `localStorage`) → `/account` and
  `/account/bookings`; `/admin` and `/staff/verify` are role-gated with full 403 pages
  (cosmetic gating until the backend enforces it).
- **Mock layers:** `apps/web/src/lib/mock/` — trains/seat data, auth, bookings, admin stats,
  ticket verification. Provisional product values are flagged (⏳ Q-nn) in `MOCK_CONFIG`.

**Demo accounts** (password `demo1234`): `customer@demo.railway`, `staff@demo.railway`,
`admin@demo.railway`.

**Handy verification PNRs:** `XR7K2M9Q` (VALID), `AB3P9L2X` (CANCELLED), `PNR7P3ND` (pending),
`M15CH123` (different trip), `OFFLINE01` (network error), anything else well-formed → INVALID.
Selecting coach **B seat 7** once per session triggers the seat-race (409) demo.

## Dependencies (added by the frontend phase — noted per AGENTS.md §10)

| Where                       | Runtime                                                                                 | Development                                                              |
| --------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `apps/web`                  | `zod`, `lucide-react`, `qrcode.react`                                                   | `jsdom`, `@testing-library/{react,dom,jest-dom,user-event}`              |
| (already pinned in Phase 0) | `next`, `react`, `tailwindcss`, `express`, `vitest`, `supertest`, `tsx`, `concurrently` | `typescript`, `eslint` 9 flat config, `prettier`, `@tailwindcss/postcss` |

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

- **Phase 0 complete:** monorepo scaffold, tooling, health check, error envelope (ADR-0001).
- **Documentation complete:** `docs/` — requirements, architecture (21 diagrams), API
  (`openapi.yaml`, 37 paths), UI/UX (wireframes, states, accessibility).
- **Frontend (current phase) complete:** all 14 routes implemented as a responsive, accessible
  UI on mock data — typecheck, lint, 25 component tests, Prettier and `next build` all green;
  Lighthouse a11y/best-practices/SEO at 1.0 on the audited pages.
- **Next:** backend phase (Express + MongoDB) per `docs/04-api/`, then wiring the web app to
  real endpoints. Open product decisions remain logged in `AGENTS.md` §11 (⏳).
