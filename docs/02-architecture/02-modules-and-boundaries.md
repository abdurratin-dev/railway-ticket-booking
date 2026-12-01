# ARC-2 — Frontend/Backend Boundaries and Module Responsibilities

## 2.1 Hard boundaries (invariants)

| #   | Rule                                                                                                                                | Enforced by                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| B-1 | Frontend never imports Mongoose models or connects to MongoDB.                                                                      | Lint/review + code review (AGENTS.md §4) |
| B-2 | Backend never imports React/Next.js modules.                                                                                        | Separate tsconfig projects               |
| B-3 | Cross-cutting contracts (DTO types, error codes, enums) live in **one shared location**, imported by both sides — never duplicated. | ⏳ D1/D2 (repo layout)                   |
| B-4 | Business rules (fare calc, state transitions, seat allocation) exist **only** in backend services.                                  | Layer review                             |
| B-5 | The browser never sees secrets: `MONGODB_URI`, `JWT_SECRET`, SSLCOMMERZ store credentials are server-only env vars.                 | AGENTS.md §9                             |
| B-6 | All API calls go through one typed client module (`api-client`), not ad-hoc `fetch`.                                                | Review                                   |

## 2.2 Backend module map (Express)

Layered inside each module: **route → validator → service → repository → model**.

```mermaid
flowchart TB
    subgraph Modules["Backend modules (vertical slices)"]
        direction TB
        M_AUTH["auth<br/>register, login, refresh, me"]
        M_USERS["users<br/>profiles, roles (admin)"]
        M_TRAINS["trains<br/>catalog + seat maps"]
        M_SCHEDULES["schedules<br/>runs, stops, times"]
        M_SEARCH["search<br/>availability queries (read-only, composes trains+schedules)"]
        M_SEATS["seats<br/>availability, holds, expiry"]
        M_BOOKINGS["bookings<br/>PNR, state machine, passengers"]
        M_PAYMENTS["payments<br/>simulated cash + SSLCOMMERZ adapter"]
        M_TICKETS["tickets<br/>e-ticket view, QR payload, validation verdicts"]
        M_CANCEL["cancellations<br/>policy + seat release (may live inside bookings)"]
        M_ADMIN["admin<br/>cross-module ops, seeding, metrics"]
    end

    M_SEARCH --> M_TRAINS
    M_SEARCH --> M_SCHEDULES
    M_BOOKINGS --> M_SEATS
    M_BOOKINGS --> M_PAYMENTS
    M_BOOKINGS --> M_TICKETS
    M_CANCEL --> M_BOOKINGS
    M_CANCEL --> M_SEATS
    M_ADMIN --> M_TRAINS
    M_ADMIN --> M_BOOKINGS
```

### Module responsibilities (single source of truth)

| Module          | Owns                                                                                          | Must NOT do                                                     |
| --------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `auth`          | Credentials, token issuance/refresh, login rate-limit                                         | Role definitions beyond token claims                            |
| `users`         | User records, role assignment (admin)                                                         | Booking logic                                                   |
| `trains`        | Train definitions, coach/seat-map config                                                      | Availability computation                                        |
| `schedules`     | Recurring runs, stops, times; date expansion                                                  | Pricing                                                         |
| `search`        | Query planning for availability results                                                       | Writes                                                          |
| `seats`         | Availability state, hold creation/expiry, atomic seat lock (D9/Q-22)                          | Payment, PNR                                                    |
| `bookings`      | Booking aggregate, state machine (Q-04), passengers, PNR generation                           | Direct payment gateway calls (delegates to `payments`)          |
| `payments`      | Payment intents, simulated cash, **SSLCOMMERZ adapter**, IPN/validation handling, idempotency | Booking state transitions (emits result; `bookings` applies it) |
| `tickets`       | e-ticket projection, QR payload build, staff validation verdict                               | Issuing tickets for unconfirmed bookings                        |
| `cancellations` | Cancellation policy (Q-17), refund computation, seat release orchestration                    | —                                                               |
| `admin`         | Admin-only orchestration + seed/reset (env-guarded, Q-35)                                     | Duplicating other modules' logic                                |

> Note: `cancellations` may be folded into `bookings` if it stays small — decide at scaffolding (ARC-9 A-1).

### Cross-cutting backend concerns (middleware, not modules)

- `middleware/validation` — Zod schema execution (D6), 400 on failure
- `middleware/auth` — JWT verification, `req.user` population
- `middleware/rbac` — role checks (Q-02 matrix)
- `middleware/error` — central error → envelope mapping (ARC-5)
- `middleware/rate-limit` — auth/search limits (Q-24)
- `config/env` — startup env validation, fail fast (AGENTS.md §9)

## 2.3 Frontend module map (Next.js, `src/app`)

```mermaid
flowchart TB
    subgraph Pages["src/app (routing)"]
        P_HOME["/ home + search form"]
        P_RESULTS["/search results"]
        P_TRAIN["/trains/[id] schedule + seats"]
        P_BOOK["/bookings/new passenger + review"]
        P_PAY["/bookings/[pnr]/pay payment choice"]
        P_TICKET["/bookings/[pnr] e-ticket + QR"]
        P_MY["/account/my-bookings"]
        P_ADMIN["/admin/* trains, schedules, bookings, users, seed"]
        P_STAFF["/staff/validate"]
        P_AUTH["/login /register"]
    end

    subgraph FE_Modules["Feature components (src/features)"]
        F_SEARCH["search feature"]
        F_SEATS["seat selector"]
        F_PASSENGER["passenger forms"]
        F_PAYMENT["payment UI: cash sim + SSLCOMMERZ redirect"]
        F_TICKET["e-ticket render + print"]
        F_ADMIN["admin tables/forms"]
        F_STAFF["scan/manual validation UI"]
    end

    subgraph Core["src/lib (shared frontend core)"]
        API["api-client (typed fetch wrapper)"]
        AUTH["auth store / session"]
        UI["ui primitives (Tailwind)"]
        TYPES["imported contracts from shared package (D2)"]
    end

    Pages --> F_SEARCH & F_SEATS & F_PASSENGER & F_PAYMENT & F_TICKET & F_ADMIN & F_STAFF
    F_SEARCH & F_SEATS & F_PASSENGER & F_PAYMENT & F_TICKET & F_ADMIN & F_STAFF --> API
    API --> TYPES
```

### Frontend responsibilities

| Area                      | Owns                                                                               | Must NOT do                                      |
| ------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------ |
| Pages (`src/app`)         | Routing, layouts, metadata, page-level composition                                 | Business rules, direct API-shape knowledge       |
| Features (`src/features`) | UI state (forms, seat pick, payment step), rendering                               | Computing fares, deciding state transitions      |
| `api-client`              | All HTTP calls, auth header injection, error-envelope parsing, redirect-on-401     | Retrying non-idempotent writes automatically     |
| Auth store                | Storing/access tokens (memory + refresh strategy per D4), role flags for UI gating | Treating UI gating as security (server enforces) |

**UI gating is cosmetic only** — every protected action is re-checked server-side (B-4, FR-038).

## 2.4 Proposed repo structure ⏳ (pending D1/D2)

Recommendation for sign-off — **monorepo** (simplifies shared types and demo ops):

```
railway-ticket-booking/
├── apps/
│   ├── web/          # Next.js + Tailwind
│   └── api/          # Express + Mongoose
├── packages/
│   └── contracts/    # shared DTO types, error codes, enums (Zod schemas → types)
├── docs/             # 01-requirements, 02-architecture, adr/
└── AGENTS.md
```

- `packages/contracts` is the single source of truth for request/response shapes (B-3).
- If D1 decides against a monorepo, the same boundaries apply with a folder-per-app layout and contracts duplicated by build step (worse — argue against).
- **Not decided:** workspace tool (npm workspaces vs pnpm/turbo), tsconfig strategy — ARC-9.

## 2.5 Dependency rules (summary)

```
web  → contracts ← api
web  ✗→ api internals      api ✗→ web
routes ✗→ mongoose directly (services/repos only)
payments ✗→ booking state (returns results; bookings applies)
```
