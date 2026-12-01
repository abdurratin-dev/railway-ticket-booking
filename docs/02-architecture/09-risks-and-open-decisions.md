# ARC-9 — Architectural Risks and Unresolved Decisions

## 9.1 Risk register

| #    | Risk                                                                                         | Impact                             | Likelihood          | Mitigation                                                                                  | Ref         |
| ---- | -------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------- | ------------------------------------------------------------------------------------------- | ----------- |
| R-1  | **Seat double-booking under concurrency**                                                    | High — breaks BR-006 trust         | Medium              | Conditional single-doc updates + concurrency tests (AC-008); decide D9/Q-22 before Phase 2  | ARC-4 §4.3  |
| R-2  | **Trusting browser return URL / forged IPN**                                                 | High — fake confirmations          | Medium              | Validation-API round trip mandatory (P-1), amount check (P-3), idempotent state guard (P-2) | ARC-4 §4.4  |
| R-3  | **SSLCOMMERZ integration details differ from assumed flow** (endpoints, payload, IPN format) | Medium — rework in payments module | Medium              | Verify against official docs at Phase start; adapter isolates change; MockGateway for tests | Q-42, ARC-7 |
| R-4  | **SSLCOMMERZ currency (likely BDT) conflicts with fare config**                              | Medium — pricing display errors    | High if unconfirmed | Resolve Q-32 (currency) before payment UI                                                   | Q-32        |
| R-5  | **IPN unreachable from local dev** (public URL required)                                     | Low — dev friction                 | High                | Tunnel (ngrok etc.) or IPN-simulation script for dev; sandbox testing checklist             | Q-42        |
| R-6  | **In-process expiry/reconciliation jobs × multiple API replicas**                            | Medium — duplicate/missed sweeps   | Medium (post-scale) | Make sweeps idempotent now; externalize when replicas added                                 | ARC-8       |
| R-7  | **Hold expiry vs late payment race (EC-003)**                                                | Medium — paid-but-expired booking  | Medium              | Payment validation checks booking state; define refund/void path (Q-41/Q-04)                | ARC-4 §4.3  |
| R-8  | **Undecided state machine (Q-04) leaking into code prematurely**                             | Medium — rework                    | Medium              | Freeze states in ADR before Phase 2 coding                                                  | Q-04        |
| R-9  | **Role model (Q-02) ambiguity → ad-hoc RBAC**                                                | Medium — authz holes               | Medium              | Declarative permission table in contracts; single RBAC middleware                           | ARC-3 §3.6  |
| R-10 | **Repo layout undecided (D1/D2) → duplicated contracts**                                     | Medium — drift FE/BE               | Medium              | Sign off monorepo proposal (ARC-2 §2.4) before scaffolding                                  | D1/D2       |
| R-11 | **QR forgery / PII in QR payload**                                                           | Medium — fraud + privacy           | Low–Med             | Opaque/signed payload + server-side verdict (BR-021, Q-14)                                  | ARC-7 §7.3  |
| R-12 | **Scope creep from demo to "production railway"**                                            | High — timeline                    | Medium              | SRS-7 in/out lists are authoritative; changes go through SRS update                         | SRS-7       |
| R-13 | **Gateway outage blocks all online payment**                                                 | Low (demo) — UX                    | Medium              | Simulated cash always available as fallback; graceful degrade by env                        | ARC-7 §7.5  |

## 9.2 Architectural decisions embedded here (propose → sign-off → ADR)

| #    | Proposal in this doc                                                                  | Status                                 | Blocked by       |
| ---- | ------------------------------------------------------------------------------------- | -------------------------------------- | ---------------- |
| A-1  | Modular monolith (not microservices); `cancellations` folded into `bookings` if small | Proposed                               | sign-off         |
| A-2  | Direct DTO responses (no `{data}` wrapper)                                            | Proposed                               | sign-off         |
| A-3  | Stateless JWT auth: short access + rotating refresh (ARC-3)                           | Proposed                               | **D4, Q-03**     |
| A-4  | Conditional single-doc updates over Mongo transactions for seat locks                 | Proposed                               | **D9/Q-22**      |
| A-5  | Monorepo `apps/web`, `apps/api`, `packages/contracts`                                 | **Accepted** (D1/D2 resolved, Phase 0) | —                |
| A-6  | Backend in-process background sweeps (interval)                                       | Proposed                               | **Q-06, Q-23**   |
| A-7  | PaymentGateway adapter with SSLCOMMERZ + simulated cash + mock                        | Proposed (gateway decided)             | D6 resolved: Zod |
| A-8  | QR generated client-side (or server-side), verified server-side                       | Proposed                               | **Q-14, Q-15**   |
| A-9  | `/api/v1` prefix used in examples                                                     | Proposed                               | **D3**           |
| A-10 | Zod for validation + shared contract schemas                                          | **Accepted** (D6 resolved, Phase 0)    | —                |

## 9.3 Open decisions carried from AGENTS.md §11 and SRS-9

**Blocks scaffolding (Phase 0):** D1, D2, D6, D7, D3, D8.
**Blocks booking/payment (Phase 2):** D4, Q-03, Q-04, D9/Q-22, Q-06, Q-23, **Q-40 (SSLCOMMERZ in MVP?)**, Q-32 (currency — SSLCOMMERZ), Q-41 (refund flow), Q-42 (SSLCOMMERZ sandbox creds + endpoint verification).
**Blocks ticketing (Phase 3):** Q-14, Q-15, Q-17.
**Blocks auth/RBAC (Phase 4):** Q-02, Q-24.
**Open but non-blocking:** Q-07, Q-09–Q-13, Q-16, Q-18–Q-21, Q-24–Q-39, D11–D14.

### New questions raised by this architecture

| ID   | Question                                                                                                                | Blocks                 |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Q-41 | SSLCOMMERZ refund/cancellation flow: use refund API, manual, or record-only in demo?                                    | ARC-4 §4.6, FF-008     |
| Q-42 | SSLCOMMERZ sandbox store credentials provisioning + confirmation of session/IPN/validation endpoints from official docs | Phase 2 payments       |
| Q-40 | (SRS-9) SSLCOMMERZ in MVP or after simulated cash?                                                                      | SRS-7 payment row, A-7 |

## 9.4 Definition of "architecture ready for Phase 1"

- [ ] D1/D2 (repo layout + contracts) signed off
- [ ] D6/D7/D3/D8 (validation lib, test framework, API prefix, pagination) decided
- [ ] D4/Q-03 (auth model) decided — design approved or amended
- [ ] Q-04 state machine ADR written (before Phase 2, but draft now)
- [ ] Q-32 currency decided (SSLCOMMERZ constraint)
- [ ] This document set reviewed; proposals A-1…A-10 accepted/amended
