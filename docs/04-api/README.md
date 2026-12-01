# 04 — API Design

RESTful API specification for the Railway Ticket Booking System. Derived from `docs/01-requirements/` (SRS) and `docs/02-architecture/` (ARC).

> ⚠️ Note: no database documents exist yet (`docs/03-database/` is pending). This API design references the collections implied by ARC-2/ARC-6 and must be re-checked when database docs are published.

| Doc   | File                                                                 | Contents                                                             |
| ----- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| API-1 | [01-api-conventions.md](./01-api-conventions.md)                     | Base URL, versioning, auth, pagination, error envelope, status codes |
| API-2 | [02-authentication.md](./02-authentication.md)                       | Register, login, refresh, logout, profile                            |
| API-3 | [03-search-stations-schedules.md](./03-search-stations-schedules.md) | Stations, trains, schedules, search, seat availability               |
| API-4 | [04-booking-reservation.md](./04-booking-reservation.md)             | Booking create/read, seat hold behavior                              |
| API-5 | [05-payments-and-webhooks.md](./05-payments-and-webhooks.md)         | Simulated cash, SSLCOMMERZ initiate/IPN/status, refunds              |
| API-6 | [06-tickets-and-cancellation.md](./06-tickets-and-cancellation.md)   | e-ticket, cancellation, cancellation estimate                        |
| API-7 | [07-admin-and-staff.md](./07-admin-and-staff.md)                     | Admin CRUD/seed, staff ticket verification                           |
| —     | **[openapi.yaml](./openapi.yaml)**                                   | **OpenAPI 3.1 specification (machine-readable)**                     |

**Status:** Design only — no controllers/routes implemented (AGENTS.md §10).
⏳ marks items pending an open decision (D3, D6, D8, Q-xx). See `docs/02-architecture/09-risks-and-open-decisions.md`.

**Scope:** 37 paths / 47 operations in `openapi.yaml`. Conditional endpoints (implemented only if their decision lands): `POST /admin/payments/{id}/refunds` (Q-41), `POST /staff/verifications/{pnr}/inspect` (Q-20).

**Spec validation (run at authoring time):** `js-yaml` parse ✓ · structural `$ref` check ✓ (44 refs, all resolve) · Redocly lint ✓ valid — 3 warnings only: 2 × placeholder server URLs (localhost/example.com, per D12 pending) and 1 × `POST /auth/logout` has no 4xx response _by design_ (idempotent, always 204).

**Gap note:** `docs/03-database/` does not exist yet — re-verify this spec against the database docs once published.
