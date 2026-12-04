# ParcelPro — Project Architecture

Status: **PROPOSAL — awaiting approval before development begins.**
Sources of truth: `ParcelPro-Client-Project-Brief.pdf` (client brief v1.0, Dec 2026), `collection.json` (developer DB spec; deleted from worktree, recoverable with `git show HEAD:collection.json`), current repo state (`api/`, `web/`).

## 1. System overview

```mermaid
flowchart LR
    U[Visitor / Customer / Operator / Admin] -->|Browser HTTPS| W[Next.js 16 App Router\nweb/]
    W -->|REST /api/v1/* (same-origin via proxy)| A[Express 5 + TypeScript API\napi/]
    A --> M[(MongoDB\nParcelPro)]
    A -->|SSLCommerz sandbox\nsession + IPN + validation| G[SSLCommerz]
    A -->|transactional email\n(password reset)| E[SMTP provider]
    W -.Google OAuth redirect.-> GO[Google]
```

- **One backend, one database, one deployable web app.** No microservices — scale is 10→25 branches, 300–500 parcels/day (brief §2); a modular monolith is the correct fit.
- The browser only ever talks to the web app's own origin; Next.js rewrites proxy `/api/*` to the Express API (dev: `localhost:5000`; prod: same domain via reverse proxy). This solves CORS **and** makes Better Auth cookies first-party (see `authentication.md`).

## 2. Stack and constraints (binding)

| Layer        | Choice                                                                                                      | Notes                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend     | Next.js 16 (App Router), TypeScript strict, Tailwind CSS v4, shadcn/ui, React Hook Form, Better Auth client | Tailwind is wired as a Turbopack loader rule in `web/next.config.ts` — no postcss config; keep one source of truth when adding shadcn |
| Backend      | Node.js, Express 5, TypeScript strict, Mongoose, Better Auth (server)                                       | Existing `api/` skeleton follows this                                                                                                 |
| API style    | REST, versioned under `/api/v1`                                                                             | JSON envelope `{ success, message, data }` (already used by `api/`)                                                                   |
| Validation   | **No Zod.** Hand-rolled type-guard validators per module (`lib/validation.ts` helpers)                      | Client validation via React Hook Form built-ins; server always re-validates                                                           |
| Package mgmt | npm (workspaces proposed — §3)                                                                              | No yarn/pnpm                                                                                                                          |

Rules honored: no business logic in route handlers; no secrets in code or client bundles (`MONGODB_URI`, SSLCommerz credentials, SMTP creds live only in server `.env`); frontend never touches the database.

## 3. Proposed monorepo structure

> **Change from current state — needs approval.** Today `api/` and `web/` are independent packages with separate lockfiles and no root manifest. Proposal: npm workspaces so one `npm install` and unified scripts work.

```
parcelpro/
├── package.json              # workspaces: ["api", "web"] (proposed)
├── tsconfig.base.json        # shared strict compiler options (proposed)
├── .gitignore                # .env, node_modules (exists)
├── AGENTS.md                 # agent instructions (exists, keep current)
├── docs/                     # this design set
│   ├── architecture.md  database-schema.md  authentication.md
│   ├── parcel-workflow.md  api-planning.md  development-roadmap.md
├── api/                      # Express API (exists)
│   ├── .env                  # MONGODB_URI, PORT, JWT/Better Auth secret, SSLCommerz, SMTP
│   └── src/
│       ├── server.ts         # bootstrap only: connect DB, listen
│       ├── app.ts            # middleware order + router mount (exists)
│       ├── config/           # env.ts, db.ts (exists)
│       ├── lib/              # validation helpers, AppError, pagination, tracking-id, pricing engine
│       ├── auth/             # Better Auth instance + requireAuth / requireRole / requireBranchScope
│       ├── middlewares/      # globalErrorHandler (exists), notFound, rate-limit
│       ├── routes/index.ts   # registry array only (exists) — thin, no logic
│       └── modules/<name>/   # route → controller → service → model (+ interface, validation)
│           └── branches/ parcels/ tracking/ pricing/ payments/ users/ dashboard/
└── web/                      # Next.js app (exists, currently create-next-app scaffold)
    └── src/
        ├── app/
        │   ├── (public)/     # landing, track/[id], fee-calculator, branches
        │   ├── (auth)/       # login, register, forgot/reset password
        │   ├── customer/     # book, my-parcels, parcel detail, payments, profile
        │   ├── operator/     # dashboard, branch parcel lists, parcel actions
        │   ├── admin/        # dashboard, branches, operators, users, parcels, payments
        │   └── layout.tsx, globals.css
        ├── components/       # ui/ (shadcn), forms/, layout/
        ├── lib/              # api-client (typed fetch), auth-client (Better Auth), utils, constants
        ├── hooks/            # session, useParcels, …
        └── types/            # REST DTO types (mirror of API contract)
```

**Ownership boundaries**

- `web/` owns presentation and UX only. Every data access goes through `lib/api-client.ts` → REST. No direct DB, no secrets (`NEXT_PUBLIC_*` only for non-sensitive values).
- `api/` owns all business rules, authorization, pricing, state transitions, and writes to MongoDB.
- `docs/` is the design record; update it when approved decisions change.

## 4. Frontend architecture

- **Route groups by role** (folders above): `(public)` needs no session; `(auth)` redirects logged-in users away; `customer/`, `operator/`, `admin/` are guarded by middleware redirects **as convenience only** — the API is the enforcement point (brief §7.4: changing a URL must never grant access).
- **Layering:** page (server component where possible) → feature components → `lib/api-client.ts` (single typed fetch wrapper: base `/api`, credentials included, envelope unwrapping, error mapping) → REST. Mutations use React Hook Form + built-in validators (no Zod, no resolver library).
- **Auth client:** `createAuthClient` from Better Auth pointing at `/api/auth` (proxied same-origin). Plugin sets on server and client must stay in sync.
- **Data strategy:** server components for public/static pages (landing, branches, tracking detail can fetch server-side for fast first paint — brief §10: <3 s on mobile); client components + api-client for dashboards and forms. No global state library in Phase 1 — server state is fetched per page; session comes from Better Auth.
- **shadcn/ui + Tailwind v4:** keep the existing Turbopack loader rule; if shadcn init adds a postcss config, reconcile to a single Tailwind source.
- **Next.js 16 is not the Next you know** — consult `web/node_modules/next/dist/docs/` before writing Next code (see AGENTS.md).

## 5. Backend architecture

**Layering (per module) — the enforced pattern:**

```
route.ts      → declares path + middleware only (auth, role, scope). ZERO logic.
controller.ts → parse HTTP (params/body), call exactly one service, build { success, message, data }
service.ts    → ALL business rules: validation, state machines, pricing, authorization decisions
model.ts      → Mongoose schema (source of truth: collection.json + approved deviations)
interface.ts  → module DTOs/types
validation.ts → hand-rolled input validators (no Zod)
```

- **Middleware chain:** `express.json` (mounted _after_ the Better Auth handler) → request logging → `routes/index.ts` registry → module routes under `/api/v1` → `notFound` → `globalErrorHandler` (already returns `{ success: false, message }`).
- **Auth layer (`auth/`):** Better Auth handles sign-in/sign-up/sessions; our middlewares (`requireAuth`, `requireRole`, `requireBranchScope`) run before controllers; services re-check resource ownership (customer owns parcel, operator's branch touches parcel).
- **Error model:** services throw `AppError(statusCode, message)`; controllers stay thin; `globalErrorHandler` is the single response formatter. Express 5 forwards async rejections — still keep explicit `try/catch → next(error)` per existing convention.
- **Cross-cutting libs:** `lib/pricing.ts` (single implementation of brief §7.1 — used by fee calculator, booking, and admin preview), `lib/tracking-id.ts` (generate + retry on collision), `lib/validation.ts`.
- **Existing code:** the `branches` module is the pattern template but must be aligned in M2 (see roadmap): bug — `createBranch` queries `branchCode` but the field is `code`; `isActive` should default rather than require; `GET/POST /api/v1/branches` currently has **no auth on create**.

## 6. Missing requirements, technical problems, open questions

Consolidated here; referenced by the other docs. Each needs a decision (many need the client).

**Gaps in the brief / spec**

1. **Estimated delivery date** — public tracking must show it (§7.7) but no SLA exists anywhere. Need: e.g. "1–3 days by zone" or omit from Phase 1 display.
2. **Unpaid prepaid bookings** — can an operator receive a prepaid parcel whose payment never completed? Proposal: blocked at `booked` until payment success; plus auto-cancel window for stale unpaid bookings (duration undefined).
3. **Admin cancellation after hand-over** — §7.3 says admin may cancel "while the rules allow" but doesn't define allow. Proposal: admin may cancel from any status **except** `out_for_delivery`, `delivered`, `cancelled` (parcel physically with rider — must deliver or fail first).
4. **`received_at_destination` missing from the spec status enum** — brief §8 step 5 and the operator action "receive incoming" imply a state between `in_transit` and `out_for_delivery`. Proposal: add it (deviation from `collection.json`, §database-schema).
5. **Google sign-up vs required unique phone** — spec makes `phone` required+unique; Google sign-up provides no phone. Proposal: phone collected in a profile-completion step, sparse unique index.
6. **Password reset needs transactional email** — "Must" (§6.1) but §11 excludes email notifications and no SMTP provider is named. Need: SMTP/API credentials and confirmation that auth emails are in scope (they are assumed in).
7. **Missing credentials** — Google OAuth client, SSLCommerz sandbox `store_id/store_passwd`, SMTP credentials, hosting target. None exist in the repo.
8. **Profile picture storage** — local disk vs object storage undecided (affects hosting/backup).
9. **COD reconciliation** — brief §3 complains about late reconciliation; Phase 1 gives dashboards + payment monitoring but no branch settlement report. Confirm scope.
10. **`payments.status: 'refunded'`** exists in spec but refunds are out of scope (§11) — keep enum value, no refund action in Phase 1.
11. **Repeatedly failed deliveries** — "retry later" is defined, but what happens after N attempts (return to sender? retention?) is undefined. Phase 1: retry indefinitely, manual admin handling.
12. **Fee calculator input** — "origin, destination, weight" (§6.1): branch-level or division-level? Proposal: branch-level dropdowns (reuses booking UX), price computed from divisions.

**Technical risks**

13. **Better Auth ↔ Express quirks** — auth handler must be mounted before `express.json()`; exact API (`toNodeHandler`, adapter, additional fields) must be verified against the installed version's docs at implementation time (no packages installed yet).
14. **Cross-origin cookies** — solved by same-origin proxy (§1); without it, `SameSite=None; Secure` + HTTPS is required and dev becomes fragile.
15. **Concurrency/duplicates** (brief §10) — unique indexes (trackingId, branch code, gateway tx id, one-success-payment-per-parcel) + conditional status updates (`findOneAndUpdate` on expected current status) + idempotent IPN handling.
16. **History immutability** — enforce with Mongoose pre-hooks that throw on any `parcel_histories` update/delete, not just convention.
17. **Repo hygiene** — `api/`, `web/`, `AGENTS.md` are currently **uncommitted**; the old `server/` deletion is also uncommitted. Baseline must be committed before feature work (roadmap M0).
18. **No test harness exists** — brief §15 demands "evidence that main flows and security rules have been tested"; test tooling is a planned install in M0/M7, not now.
