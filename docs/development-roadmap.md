# ParcelPro — Development Roadmap

Status: **PROPOSAL — dates "to be agreed" with the client (brief §16); milestones below are relative (M0 = start of work).**
Scope: all **Must** items of the brief; **Should** items are slotted but droppable (marked). Nothing is built until this plan is approved (brief §14).

## 0. Prerequisites needed from the client before/during build

| #   | Item                                                                                                                                                                                                             | Needed by                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| P1  | Google OAuth client ID/secret                                                                                                                                                                                    | M1 (Google login)             |
| P2  | SMTP credentials for password-reset email                                                                                                                                                                        | M1                            |
| P3  | SSLCommerz sandbox `store_id/store_passwd` + return-URL allow-list                                                                                                                                               | M5                            |
| P4  | Hosting target + backup expectations (brief §10)                                                                                                                                                                 | M7 deploy                     |
| P5  | Decisions on the 12 open questions (architecture §6) — ETA SLA, unpaid-prepaid gate, admin-cancel window, `received_at_destination`, phone-on-Google, COD reconciliation scope, fee-calculator input level, etc. | before M3 (several before M1) |
| P6  | Confirmation of demo data contents (branches/operators/admin/customer — brief §15)                                                                                                                               | M7                            |

## 1. Milestones

### M0 — Foundation (≈1 week)

- Commit current baseline (`api/`, `web/`, `AGENTS.md` are uncommitted — arch risk #17); retire stale `server/` deletion cleanly.
- npm workspaces root (`package.json`, shared `tsconfig.base.json`) — _if monorepo proposal approved (architecture §3)_.
- API: env/config hardening, `AppError` + error envelope, `lib/validation.ts`, rate-limit middleware, `parcel-state` skeleton, seed-script scaffolding.
- Web: app shell, layout, route groups, `lib/api-client`, `lib/auth-client`, shadcn/ui init (reconciled with Tailwind v4 turbopack rule).
- Install test tooling (vitest + supertest for API) — the only package install wave besides framework deps.
- **Exit:** `npm run type-check` (api), `npm run lint` + `npm run build` (web) green; health endpoint returns JSON.

### M1 — Authentication & roles (≈1 week) — _needs P1, P2, P5_

- Better Auth in Express (handler before body parser), users mapping (database-schema §4.1), role/status additional fields.
- Middleware: `requireAuth`, `requireRole`, `requireBranchScope`; session-per-request status check; suspend + session wipe.
- Web: register/login/logout/forgot/reset, Google login, role redirects, profile page; admin-only operator creation API.
- Seed: first admin (approved script) + demo accounts.
- **Exit (brief §17.5, §17.6):** customer signup works; suspended user blocked on next request; customer cannot reach operator/admin routes; operator/admin never appear in public signup.

### M2 — Branches & public site (≈1 week)

- Harden existing branches module (fix `branchCode` bug, `isActive` default, admin-guarded CRUD) + public list endpoint.
- Landing page with Tracking ID search box, coverage copy, fee calculator (public `fee-quote` + pricing engine + seeded rules), public tracking page (sanitized DTO), branch list page; branch map (**Should** — Leaflet + OSM, drop if time-constrained).
- **Exit:** visitor tracks a seeded parcel and sees no private data (§17.4); fee quote matches brief §7.1 examples (60 / 120 / 160).

### M3 — Booking & customer dashboard (≈1 week) — _needs P5 (ETA, unpaid-prepaid gate)_

- `POST /parcels` (price snapshot, trackingId generation), my-parcels list/search/filter, parcel detail with timeline, customer cancel (T9), profile updates.
- **Exit:** customer books prepaid + COD parcels and receives tracking IDs (§17.1 first half); cancellation rules hold.

### M4 — Parcel operations (≈1–1.5 weeks) — _needs P5 (`received_at_destination`)_

- Full state machine T1–T8 + T10 (admin), atomic transitions, append-only history guards.
- Operator: dashboard counters, four parcel views, actions endpoint incl. failure reasons, retry, same-branch shortcut; branch-scoped authorization end-to-end.
- **Exit (§17.2, §17.3):** parcel moves through every stage at correct branches; wrong-branch action refused (scenario 4); failure recorded with reason and retried; history immutable.

### M5 — Payments (≈1 week) — _needs P3_

- SSLCommerz session creation, IPN endpoint, validation-API verification, idempotent payment upsert, resume-payment UX, payment-status polling, `me/payments`; prepaid gate on T1; admin payment monitoring.
- **Exit (§17.1):** sandbox prepaid payment completes; abandoned payment can be resumed without duplicate booking; double-charge impossible; forged IPN rejected.

### M6 — Admin (≈1 week)

- Admin dashboard totals (all 10 counters), user management (search/filter/status), operator management (create/reassign/suspend), branch CRUD + activate/deactivate, all-parcels oversight + admin cancel (T10), payment filters.
- **Exit (§17.7):** totals correct against seeded data; admin can perform every §6.4 action.

### M7 — Hardening, evidence, delivery (≈1 week)

- Security pass against architecture §6/§9 checklists (authz matrix tests: role × resource × branch — the brief's §15 "evidence" deliverable).
- API integration tests for: transitions, cancellation rules, COD gate, payment idempotency, public-privacy DTO, suspension immediacy.
- Demo data finalization (P6), admin/operator user guide (short), README setup instructions, production deploy (P4), walkthrough session (§15).
- **Exit:** all eight §17 acceptance criteria demonstrated on the live site, mobile-tested (§10).

**Total: ≈7–8 weeks** to final delivery; first working demo ≈ end of M4 (booking + movement + tracking).

## 2. Cross-milestone engineering standards

- Order of verification for every change: `api: npm run type-check` → `web: npm run lint` → `web: npm run build` (no test runner exists until M0 installs one; then add `api: npm test` before build). Source: AGENTS.md.
- TypeScript strict everywhere (already enabled in both tsconfigs — keep it).
- No logic in route handlers; every new endpoint lands as route/controller/service/validation in one module.
- Docs updated in the same PR as any approved decision change (this file set is the living contract).
- Next.js 16: read `web/node_modules/next/dist/docs/` before writing Next code; never delete AGENTS.md managed blocks.

## 3. Risks

| Risk                                                                           | Impact      | Mitigation                                                                                                     |
| ------------------------------------------------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------- |
| Better Auth × Express integration surprises (handler ordering, adapter quirks) | M1 slippage | Spike in M0/M1 first day; fallback documented: same flow with our own session layer (last resort, re-estimate) |
| SSLCommerz sandbox quirks (IPN delays, validation API)                         | M5 slippage | Build validate-path first (sync), treat IPN as reinforcement; keep manual "mark paid" dev-only tool            |
| Open questions unanswered (P5)                                                 | M3+ blocked | Client responds within 2 working days (brief §18); decisions logged in docs before coding them                 |
| Scope creep from Should items / new ideas                                      | Timeline    | This roadmap is the scope contract; changes require re-approval                                                |
| Uncommitted baseline lost                                                      | Re-work     | M0 first task: commit                                                                                          |
| Single-developer knowledge concentration                                       | Delivery    | docs/ + AGENTS.md kept current; walkthrough at M7                                                              |

## 4. Assumptions

- English-only UI at launch (brief §10); copy centralized so Bangla i18n can follow.
- One currency (BDT), weights in kg, divisions/districts of Bangladesh are reference data seeded by us.
- Phase 1 = responsive web only; no apps, no SMS, no GPS (brief §11).
- The brief's indicative volumes (§2) are treated as upper bounds for design (simple indexes, no caching layer needed at this scale).
- Fictional/training project: SSLCommerz and Google integrations run against sandbox/test credentials.
