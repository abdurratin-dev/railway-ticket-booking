# AGENTS.md — Railway Ticket Booking System

Instructions for all AI agents and developers working in this repository. Follow them in every development phase. Do not implement features beyond the current phase's scope.

## 1. Project Overview

Full-stack Railway Ticket Booking System.

**Confirmed stack (do not change without updating this file):**

- Frontend: Next.js + TypeScript + Tailwind CSS
- Backend: Node.js + Express.js + TypeScript
- Database: MongoDB

**Architecture principles:**

- Follow the frontend/backend separation defined in §4.
- Keep business logic out of UI components and out of route handlers where a service layer can hold it.
- Small, composable modules over large multi-purpose files.
- Explicit data flow: route → validation → service → repository/model → response.
- Fail fast on invalid input; never silently coerce bad data.
- No feature work until its design decisions are recorded (see §11).

## 2. Coding Standards & Naming Conventions

- Files: `kebab-case.ts` / `.tsx` (e.g., `booking-service.ts`, `BookingCard.tsx`).
- Types, interfaces, classes, enums: `PascalCase`.
- Variables and functions: `camelCase`.
- Constants (module-level `const`): `UPPER_SNAKE_CASE`.
- React components: `PascalCase`, one primary component per file.
- Express route paths: lowercase, plural, resource-oriented (`/api/bookings`, `/api/trains/:id`).
- MongoDB collections: plural `lowerCamelCase` or `snake_case` — pick one in phase 1 and stay consistent.
- Use named exports by default; default exports only for Next.js pages/layouts.
- No `any` (see §3). Prefer precise types over type assertions (`as`).
- Keep files focused; split when a file exceeds ~300 lines of meaningful code.
- Comments explain _why_, not _what_. No commented-out code in commits.

## 3. TypeScript Strict Mode

- `tsconfig.json` must have `"strict": true`. No relaxation of individual strict flags.
- Enable and keep clean: `noUncheckedIndexedAccess`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `exactOptionalPropertyTypes` (adopt in phase 1 if compatible with chosen Next.js/Express configs).
- No `any`; use `unknown` and narrow, or define a type.
- No non-null assertions (`!`) unless proven safe and justified.
- Validate external data (request bodies, env vars, API responses) with a schema validator before use — types alone are not runtime validation.
- `npm run typecheck` must pass with zero errors before any commit.

## 4. Frontend / Backend Separation

- Frontend (`src/app` for Next.js) renders UI and calls the backend API. It never connects to MongoDB directly.
- Backend (Express) owns routes, validation, business logic, and database access.
- Communication is via HTTP JSON endpoints under `/api/...`.
- Shared types (API contracts, DTOs) live in a shared location agreed in §11 and are imported by both sides — never duplicated by hand.
- Do not put secrets or DB credentials in frontend code or `NEXT_PUBLIC_*` vars unless intentionally public.
- Styling: Tailwind CSS only; no CSS-in-JS or global stylesheets beyond minimal resets.

## 5. Security & Validation Rules

- Validate **every** request body, query, and params with a schema validator (e.g., Zod) on the Express side; reject with 400 and a clear message.
- Authenticate protected routes via middleware; authorize per-role where roles exist.
- Hash passwords with bcrypt/argon2 — never store or log plaintext passwords.
- Never log tokens, passwords, or full payment data.
- Use Helmet, CORS with an explicit allowlist, and rate limiting on the Express app.
- Prevent NoSQL injection: never pass raw client input into query filters; cast and validate explicitly.
- Keep secrets in environment variables only (see §9). No secrets in code, commits, or `.env` files that get committed.
- Handle errors with a consistent shape; never leak stack traces or internal messages to clients in production.

## 6. Database & API Design Standards

**MongoDB:**

- Define Mongoose schemas/models with explicit types; enable required fields and sensible defaults.
- Index fields used in queries (lookup by train, date, PNR, user) — record chosen indexes in code comments or docs.
- Use consistent timestamp fields (`createdAt`, `updatedAt`) via schema timestamps.
- Design for atomic seat-booking operations (transactions or conditional updates) — implementation decided in phase 1 (§11).

**API:**

- RESTful, resource-based, versioned prefix `/api/v1` (confirm in §11).
- Standard methods: `GET` read, `POST` create, `PUT/PATCH` update, `DELETE` delete.
- Consistent JSON error envelope, e.g. `{ "error": { "code": string, "message": string } }`.
- HTTP status codes used correctly: 200/201, 204, 400, 401, 403, 404, 409, 422, 500.
- Paginate list endpoints (`limit`/`offset` or cursor — decide in §11).
- Never return raw Mongo `_id` mutation errors or internal documents unintentionally; shape responses as DTOs.

## 7. Testing Requirements

- Backend: unit tests for services/utilities and integration tests for API routes (Jest + Supertest or agreed alternative — §11).
- Frontend: component tests for critical flows (search, booking, payment confirmation) with Testing Library.
- Every bug fix ships with a regression test when practical.
- Critical-path coverage required: validation, auth middleware, booking/seat-availability logic, payment handling.
- `npm test` and `npm run typecheck` must pass before merge. Aim for meaningful coverage of business logic, not percentage vanity.

## 8. Documentation Requirements

- Update `AGENTS.md` whenever a decision in it changes.
- Keep `README.md` current: setup, env vars, scripts, architecture summary.
- Document every API endpoint (method, path, auth, payload, response, errors) in a central API doc (location decided in §11).
- Record architectural decisions in `docs/adr/` (one file per decision) once the project moves past scaffolding.
- Comment non-obvious business rules (seat allocation, fare calculation, cancellation windows).

## 9. Git & Environment Variables

**Git:**

- Branches: `main` for stable code; feature branches `feat/<short-desc>`, fixes `fix/<short-desc>`, chores `chore/<short-desc>`.
- Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:` — imperative, concise subject.
- Never commit `.env*`, secrets, `node_modules`, build outputs, or IDE config not agreed by the team. Verify `.gitignore` covers these.
- No direct commits to `main`; use pull requests / review before merge (process finalized in §11).
- Do not rewrite published history.

**Environment variables:**

- All config via env vars read and validated at startup (fail fast on missing required vars).
- Provide `.env.example` listing every variable with placeholder values and comments.
- `.env` and `.env.local` are git-ignored; only `.env.example` is committed.
- Separate prefixes/naming per side if needed (`NEXT_PUBLIC_` for frontend-public values only).
- Known required vars (to be confirmed): `MONGODB_URI`, `PORT`, `JWT_SECRET`/auth secret, `NODE_ENV`.

## 10. Scope Rules for Agents

- Implement only the current phase's tasks. Do not scaffold features, models, or routes "for later".
- Do not add dependencies without noting them here or in the phase plan.
  **Noted (frontend phase):** `apps/web` added `zod` (D6), `lucide-react` (icons), and
  `qrcode.react` (e-ticket QR); dev-only `jsdom` + `@testing-library/{react,dom,jest-dom,user-event}`
  for component tests (D7). Pinned stack unchanged (see README → Dependencies).
- Do not invent product decisions (pricing rules, cancellation policy, seat classes, roles). Ask or record in §11.
- Treat this file as authoritative; when it conflicts with generated code, fix the code.

## 11. Unresolved Decisions (record, do not guess)

Track open questions here until decided. Move resolved items into the relevant section above.

| #   | Decision                                                                  | Status       | Notes                                                                                                                                                 |
| --- | ------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Repo layout: monorepo (`apps/web`, `apps/api`) vs separate folders        | **Resolved** | npm workspaces monorepo: `apps/web`, `apps/api`, `packages/contracts` — initialized in Phase 0 (see `docs/adr/0001-monorepo-and-tooling.md`)          |
| D2  | Shared types/package location and import strategy                         | **Resolved** | `packages/contracts` (`@railway/contracts`), consumed as TS source; web via `transpilePackages`, api via tsx                                          |
| D3  | API versioning prefix (`/api/v1` vs `/api`)                               | Open         | §6 (provisional `/api/v1` used in scaffold)                                                                                                           |
| D4  | Auth mechanism: JWT (access+refresh) vs session                           | Open         | §5, §9                                                                                                                                                |
| D5  | User roles and permission model                                           | Open         | §5                                                                                                                                                    |
| D6  | Schema/validation library (Zod vs alternatives)                           | **Resolved** | **Zod** — chosen by stakeholder; used for env validation at startup and required on every endpoint (§3, §5)                                           |
| D7  | Test framework choice (Jest/Vitest + Supertest)                           | **Resolved** | **Vitest** everywhere + **Supertest** for API integration tests (wired in Phase 0; §7)                                                                |
| D8  | Pagination style (offset vs cursor)                                       | Open         | §6                                                                                                                                                    |
| D9  | Booking atomicity approach (Mongo transactions vs conditional update)     | Open         | §6                                                                                                                                                    |
| D10 | Payment provider: **SSLCOMMERZ** (sandbox for demo)                       | **Resolved** | Decided by stakeholder; flow in `docs/02-architecture/04-booking-payment-flow.md`. Open sub-questions: MVP vs post-MVP timing (Q-40), currency (Q-32) |
| D11 | Product rules: seat classes, fare calculation, cancellation/refund policy | Open         | Must not be invented                                                                                                                                  |
| D12 | Deployment target and CI/CD provider                                      | Open         | §8, §9                                                                                                                                                |
| D13 | API documentation tool/location                                           | Open         | §8                                                                                                                                                    |
| D14 | Branch protection / PR review process                                     | Open         | §9                                                                                                                                                    |
