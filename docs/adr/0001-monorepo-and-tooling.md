# ADR-0001: Monorepo layout and core tooling

- **Status:** Accepted (Phase 0, 2026-11-30)
- **Decisions:** D1, D2, D6, D7 (AGENTS.md §11)

## Context

The project starts from an empty repository. Decisions D1 (repo layout), D2 (shared types), D6 (validation library), and D7 (test framework) block scaffolding (docs/02-architecture/09-risks-and-open-decisions.md §9.3). The stakeholder specified the stack (Next.js, Express, MongoDB, Tailwind, Zod, Vitest + Supertest) and a monorepo initialization.

## Decision

1. **Monorepo with npm workspaces** (Node ≥ 20.19, npm 11):

   ```
   apps/web      → Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
   apps/api      → Express 5 + TypeScript, run via tsx
   packages/contracts → @railway/contracts: shared error codes/constants (TS source)
   ```

2. **Shared contracts as TS source** — `@railway/contracts` exports `./src/index.ts`; consumed by the API through tsx and by the web app through `next.config.ts` `transpilePackages`. No build step for the package.

3. **Validation: Zod** (v4) — startup env validation (`apps/api/src/config/env.ts`, fail fast) and, from Phase 1, request validation on every endpoint (AGENTS.md §5).

4. **Testing: Vitest** in all workspaces + **Supertest** for API integration tests.

5. **TypeScript 5.9 with the full strict set** from `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `exactOptionalPropertyTypes`. (TypeScript 7 exists but `typescript-eslint` supports `<6.1.0`; ESLint stays at v9 because `eslint-plugin-import`/`jsx-a11y` from `eslint-config-next` cap at `^9`.)

6. **ESLint 9 flat config per workspace** (native `eslint-config-next` flat presets — no FlatCompat) + **Prettier** at the repo root.

7. **API runs via `tsx`** (no compile step) in dev and prod; `next build` handles the web production build.

## Consequences

- One `npm install`, one `npm run check` (typecheck + lint + test + format) at the root gates every change (AGENTS.md §7).
- Cross-package imports are type-checked in one shot; contract changes break both apps at compile time (AGENTS.md §4, B-3).
- API has no emitted `dist/`; deployment must run `tsx src/index.ts` (or revisit with bundling if cold start ever matters — demo scale: not needed).
- Adding a workspace = new folder under `apps/` or `packages/` + entry in the root `workspaces` glob (already `apps/*`, `packages/*`).

## Alternatives considered

- **Separate folders / two repos:** rejected — duplicated configs and contract drift (D2 risk).
- **Turborepo/pnpm:** rejected for Phase 0 — npm workspaces is built-in and sufficient at demo scale; revisit only if build times demand caching (D12/CI).
- **Jest:** superseded by stakeholder decision (D7).
- **TypeScript 7 / ESLint 10:** blocked by ecosystem support (see Decision 5/6); revisit when `typescript-eslint` and `eslint-config-next` plugins allow it.
