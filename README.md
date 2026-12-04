# ParcelPro

Online courier management platform for **Bangla Express Courier Ltd.** — built with Next.js, Express, TypeScript, and MongoDB.

> **Stage:** monorepo scaffold. Business modules, database models, and payment integration are intentionally not implemented yet — the approved design lives in [`docs/`](docs/) and is implemented milestone by milestone (see [`docs/development-roadmap.md`](docs/development-roadmap.md)).

## Tech stack

| Layer    | Technology                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, React Hook Form, Better Auth client |
| Backend  | Node.js, Express 5, TypeScript, MongoDB (Mongoose), Better Auth                                      |
| Tooling  | pnpm workspaces, Turbopack, ESLint (flat config), Prettier, `tsc` strict                             |

## Repository structure

```
parcelpro/
├── apps/
│   ├── web/          # Next.js frontend  (http://localhost:3000)
│   └── server/       # Express API       (http://localhost:5000)
├── packages/
│   ├── shared/       # Shared TypeScript package (API envelope types, constants)
│   └── config/       # Shared tsconfig.base.json
├── docs/             # Approved architecture & design documents
├── pnpm-workspace.yaml
└── package.json      # Root scripts
```

## Prerequisites

- **Node.js ≥ 20.9**
- **pnpm 12** (pinned via `packageManager`; enable with `corepack enable pnpm`)

## Getting started

```bash
pnpm install                          # install all workspace dependencies

cp apps/server/.env.example apps/server/.env   # configure the API (PORT, MONGODB_URI, …)
cp apps/web/.env.example apps/web/.env         # configure the web app (API_PROXY_TARGET)

pnpm dev                              # start BOTH apps (web + server, with hot reload)
```

- Web app: <http://localhost:3000>
- API health check: <http://localhost:5000/api/v1/health> (also reachable via <http://localhost:3000/api/v1/health> through the same-origin proxy)

## Commands

| Command             | What it does                                                |
| ------------------- | ----------------------------------------------------------- |
| `pnpm dev`          | Start frontend + backend together (dev mode, hot reload)    |
| `pnpm dev:web`      | Start frontend only                                         |
| `pnpm dev:server`   | Start backend only                                          |
| `pnpm build`        | Build everything (shared → server → web, topological order) |
| `pnpm build:web`    | Build frontend only                                         |
| `pnpm build:server` | Build backend only                                          |
| `pnpm type-check`   | Type-check all packages (`tsc --noEmit`, strict)            |
| `pnpm lint`         | Lint all packages (ESLint)                                  |
| `pnpm format`       | Format the repo with Prettier                               |

> **Fresh clone note:** run `pnpm build` (or start a dev server once) before `pnpm type-check` — Next.js generates global types (`LayoutProps`, …) into `.next/types` on the first run.

## Environment variables

| File               | Variable           | Purpose                                                                   |
| ------------------ | ------------------ | ------------------------------------------------------------------------- |
| `apps/server/.env` | `PORT`             | API port (default `5000`)                                                 |
|                    | `NODE_ENV`         | `development` / `production` / `test`                                     |
|                    | `MONGODB_URI`      | MongoDB connection string (used from milestone M1)                        |
| `apps/web/.env`    | `API_PROXY_TARGET` | Backend URL that `/api/*` is proxied to (default `http://localhost:5000`) |

`.env` files are gitignored — never commit secrets. `.env.example` files are safe templates.

## Design documentation

| Document                                                   | Contents                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| [docs/architecture.md](docs/architecture.md)               | System overview, monorepo layout, frontend/backend layering, open questions |
| [docs/database-schema.md](docs/database-schema.md)         | Collections, indexes, relationships, approved schema deviations             |
| [docs/authentication.md](docs/authentication.md)           | Roles, authorization matrix, session/revocation strategy                    |
| [docs/parcel-workflow.md](docs/parcel-workflow.md)         | Parcel state machine and transition rules                                   |
| [docs/api-planning.md](docs/api-planning.md)               | REST endpoint plan and payment integration architecture                     |
| [docs/development-roadmap.md](docs/development-roadmap.md) | Milestones M0–M7 with exit criteria                                         |

## Conventions

- TypeScript **strict** everywhere (shared options in `packages/config/tsconfig.base.json`).
- **No Zod** — input validation is hand-rolled per module (project rule).
- Business logic never lives in route handlers; frontend never touches the database.
- Every API response uses the `{ success, message, data }` envelope.
