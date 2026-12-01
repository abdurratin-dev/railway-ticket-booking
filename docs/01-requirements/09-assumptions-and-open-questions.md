# SRS-9 — Assumptions and Unresolved Questions

**Rule: unresolved questions must be answered by stakeholders before the dependent code is written. Do not guess.** Resolved answers move into the relevant SRS section and, if engineering-relevant, into `/AGENTS.md` §11.

## 9.1 Assumptions (believed true; confirm to promote to requirements)

| ID   | Assumption                                                                                                                | If false                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| A-01 | The platform is a **demo**: synthetic data, no real payment, no legal/compliance certification needed.                    | Scope grows significantly (compliance, PCI) |
| A-02 | The railway catalog (trains, routes, schedules) is authored by admins/seed data, not imported from an external authority. | FR-029/FR-030 change to integration work    |
| A-03 | English-only UI for MVP.                                                                                                  | Adds FF-010 work                            |
| A-04 | Single-currency fares, no tax/GST complexity (until Q-32 answered).                                                       | BR-007 changes                              |
| A-05 | One seat map per train type/coach configuration, defined in admin data.                                                   | Seat modeling (Q-12) changes                |
| A-06 | Booking is web-only (responsive); no native app.                                                                          | NFR scope changes                           |
| A-07 | Staff validate via the same web app (no dedicated scanner hardware requirement; phone camera/manual entry suffices).      | FF-007/hardware work                        |
| A-08 | Demo scale: ≤ ~100 trains, ≤ ~10k bookings — single MongoDB instance suffices.                                            | NFR-001/004 change                          |
| A-09 | Email is not required for MVP login (see Q-03).                                                                           | Auth flow changes                           |
| A-10 | Cancellation in MVP is customer self-service + admin override only; no customer support chat.                             | US-023 covers partial                       |

## 9.2 Unresolved questions

Status: **Open** / **Blocked by** / **Resolved** (with answer + where recorded).
Cross-referenced with AGENTS.md §11 (D-numbers) where the same decision appears.

### Product & domain

| ID   | Question                                                                                         | Blocks                         | Related | Status |
| ---- | ------------------------------------------------------------------------------------------------ | ------------------------------ | ------- | ------ |
| Q-01 | Trip/journey data model: single-leg (A→B per train run) or multi-leg itineraries with transfers? | FR-001, data model             | A-02    | Open   |
| Q-03 | Guest booking vs mandatory accounts vs both? Email login vs phone/OTP?                           | FR-027/028, EC-027, A-09       | D4      | Open   |
| Q-07 | Max seats per booking?                                                                           | FR-007, BR-005, AC-010         | —       | Open   |
| Q-09 | Passenger fields required: age, gender, ID proof, contact? Validation rules and unicode limits?  | FR-011, EC-013                 | —       | Open   |
| Q-10 | Search filters/sort set for MVP (time, duration, class, availability)?                           | FR-003, AC-005                 | —       | Open   |
| Q-11 | Terminology: "trip", "journey", "run", "leg" — pick one for code + UI.                           | All naming                     | —       | Open   |
| Q-12 | Seat availability display: counts only, list, or visual coach map?                               | FR-006, FF-004                 | A-05    | Open   |
| Q-13 | Fare formula: base fare, distance vs flat, class multipliers, rounding?                          | FR-016, BR-007, AC-016         | D11     | Open   |
| Q-16 | Partial (per-passenger) cancellation in future scope?                                            | FR-023, FF-005                 | —       | Open   |
| Q-17 | Cancellation policy: time window, fee/%, boundary inclusivity, refund instrument.                | FR-024, BR-009, AC-023, EC-028 | D11     | Open   |
| Q-18 | Cancellation reason codes needed?                                                                | FR-026                         | —       | Open   |
| Q-19 | Which admin metrics matter?                                                                      | FR-033, FF-003                 | —       | Open   |
| Q-31 | Out-of-service/blocked seats: needed?                                                            | BR-003                         | —       | Open   |
| Q-32 | Currency, tax, rounding rules?                                                                   | BR-007, A-04                   | D11     | Open   |
| Q-33 | Can admin un-cancel (reinstate) a booking?                                                       | BR-014                         | —       | Open   |
| Q-34 | Admin delete train with future bookings: block, soft-disable, or cascade-cancel?                 | BR-026                         | —       | Open   |
| Q-36 | Train cancelled by admin after sales: policy for affected bookings?                              | EC-009                         | —       | Open   |
| Q-37 | Timezone convention for schedules and display.                                                   | EC-010                         | —       | Open   |

### Payments

| ID   | Question                                                                                                                            | Blocks                                 | Related | Status                  |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ------- | ----------------------- |
| Q-04 | Exact booking + payment state machine (states and legal transitions).                                                               | FR-013, BR-010, EC-003, EC-022, EC-030 | D4      | Open                    |
| Q-05 | ~~Future online payment provider(s)~~ **RESOLVED: SSLCOMMERZ (sandbox)** — remaining: IPN/validation contract details, refund flow. | FR-017/018, FF-001                     | D10     | **Resolved (provider)** |
| Q-40 | Is SSLCOMMERZ integration in MVP or post-MVP (after simulated cash)?                                                                | SRS-7 §7.1 payment row                 | D10     | Open                    |
| Q-06 | Seat hold duration and expiry mechanism (interval job vs lazy expiry).                                                              | FR-009/010, BR-004, EC-002             | D9      | Open                    |

### Ticketing & staff

| ID   | Question                                                                | Blocks                 | Related     | Status |
| ---- | ----------------------------------------------------------------------- | ---------------------- | ----------- | ------ |
| Q-08 | Ticket delivery channel (download only, email, SMS)?                    | FF-002                 | —           | Open   |
| Q-14 | QR payload design: signed token vs PNR-only vs URL; anti-forgery level. | FR-020, BR-021, EC-026 | —           | Open   |
| Q-15 | QR library / generation side (server vs client)?                        | FR-022                 | D6-adjacent | Open   |
| Q-20 | Ticket inspection marking: one-scan-per-trip enforcement?               | FR-037, BR-022, FF-006 | —           | Open   |
| Q-30 | Offline validation requirement for staff?                               | US-032, FF-007         | —           | Open   |
| Q-38 | PNR lookup response uniformity to prevent enumeration?                  | EC-017                 | —           | Open   |

### Roles, engineering & process

| ID   | Question                                                                                                   | Blocks                         | Related | Status |
| ---- | ---------------------------------------------------------------------------------------------------------- | ------------------------------ | ------- | ------ |
| Q-02 | Role/permission matrix: exactly what can Customer / Staff / Admin do? Can one account hold multiple roles? | FR-032, FR-038, BR-025, US-024 | D5      | Open   |
| Q-21 | Performance/concurrency targets — are NFR-001/004 numbers acceptable?                                      | NFR-001, NFR-004               | —       | Open   |
| Q-22 | Seat-lock mechanism: Mongo transactions vs conditional update vs distributed lock.                         | NFR-005                        | D9      | Open   |
| Q-23 | Hold-expiry implementation (cron, TTL index, lazy check).                                                  | NFR-007                        | Q-06    | Open   |
| Q-24 | Rate-limit numbers for auth/search.                                                                        | NFR-012                        | —       | Open   |
| Q-25 | Is WCAG 2.1 AA required or aspirational for the demo?                                                      | NFR-017                        | —       | Open   |
| Q-26 | Browser support matrix.                                                                                    | NFR-023                        | —       | Open   |
| Q-27 | Deployment target + CI/CD provider.                                                                        | NFR-025                        | D12     | Open   |
| Q-28 | Personal-data retention and deletion policy for demo.                                                      | NFR-027                        | —       | Open   |
| Q-29 | Full audit log required for admin actions?                                                                 | NFR-028                        | —       | Open   |
| Q-35 | Env guard for seed/reset scripts.                                                                          | BR-027, EC-036                 | —       | Open   |
| Q-39 | Request body size limits.                                                                                  | EC-035                         | —       | Open   |

### Repo/engineering decisions mirrored from AGENTS.md §11

| ID  | Question                                              | Status                                                 |
| --- | ----------------------------------------------------- | ------------------------------------------------------ |
| D1  | Monorepo vs separate folders                          | **Resolved** — npm workspaces monorepo (AGENTS.md §11) |
| D2  | Shared types location/import strategy (depends on D1) | **Resolved** — `packages/contracts` (AGENTS.md §11)    |
| D3  | API prefix `/api/v1` vs `/api`                        | Open (provisional `/api/v1` in scaffold)               |
| D6  | Schema validation library (Zod?)                      | **Resolved** — Zod (AGENTS.md §11)                     |
| D7  | Test framework (Jest/Vitest + Supertest)              | **Resolved** — Vitest + Supertest (AGENTS.md §11)      |
| D8  | Pagination style (offset vs cursor)                   | Open                                                   |
| D13 | API documentation tool/location                       | Open                                                   |
| D14 | Branch protection / PR review process                 | Open                                                   |

## 9.3 Recommended resolution order (for the next planning session)

1. **D1 + D2** (repo layout) — blocks scaffolding.
2. **Q-03, Q-04, Q-02** (auth, state machine, roles) — blocks booking flow.
3. **Q-06, Q-22** (holds, atomicity) — blocks seat booking.
4. **Q-13, Q-17, Q-32** (fare + cancellation policy) — blocks payment/cancellation UX copy.
5. **Q-14, Q-15** (QR design) — blocks ticketing.
6. **D6, D7, D3, D8** (tooling) — blocks phase 1 implementation.
7. Everything else before its feature phase (SRS-7 §7.3).
