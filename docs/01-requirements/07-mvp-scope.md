# SRS-7 — MVP Scope and Future Features

## 7.1 MVP (Phase scope for demo launch)

**In MVP:**

| Area               | Included                                                         |
| ------------------ | ---------------------------------------------------------------- |
| Search & schedules | FR-001–FR-005                                                    |
| Seats              | FR-006–FR-010 (availability, selection, hold + expiry)           |
| Booking            | FR-011–FR-014 (passenger info, state machine, PNR)               |
| Payment            | FR-015–FR-017 (simulated cash only; online = interface only)     |
| Tickets            | FR-019–FR-022 (e-ticket + QR)                                    |
| Cancellation       | FR-023–FR-026                                                    |
| Admin              | FR-029–FR-032, FR-034 (trains, schedules, bookings, users, seed) |
| Staff              | FR-035–FR-036 (validate by QR/PNR)                               |
| Cross-cutting      | FR-038–FR-040; NFRs per SRS-3                                    |

**Explicitly NOT in MVP:**

- Real online payment gateway (interface/extension point only).
- Email/SMS ticket delivery.
- Reports/dashboards (FR-033).
- Partial/passenger-level cancellation (FR-023 whole-booking only).
- Offline validation app for staff (web validation only).
- Multi-currency, loyalty, waiting list, RAC, quota-based booking, tatkal-style dynamic pricing.
- Real railway data feeds / third-party integrations.

## 7.2 Future Features (post-MVP backlog)

| ID     | Feature                                                    | Depends on                |
| ------ | ---------------------------------------------------------- | ------------------------- |
| FF-001 | Online payment gateway integration (card/UPI/wallet)       | Q-05, FR-017, FR-018      |
| FF-002 | Email/SMS ticket delivery                                  | Q-08                      |
| FF-003 | Reports & admin dashboards                                 | FR-033, Q-19              |
| FF-004 | Seat map visual picker (coach layout)                      | Q-12                      |
| FF-005 | Partial (per-passenger) cancellation with pro-rata refunds | Q-16, Q-17                |
| FF-006 | Ticket inspection marking / anti-reuse for staff           | Q-20                      |
| FF-007 | Offline-capable staff validation                           | Q-30                      |
| FF-008 | Refund processing records for online payments              | FF-001, Q-17              |
| FF-009 | Waitlist / seat-release queue                              | post-MVP product decision |
| FF-010 | Multi-language UI                                          | post-MVP                  |
| FF-011 | Loyalty, saved passengers, quick re-booking                | post-MVP                  |

## 7.3 Suggested phasing (for planning only — not committed)

1. **Phase 0:** Decisions & scaffolding — resolve D1–D7 (AGENTS.md §11), Q-01…Q-17 blocking items.
2. **Phase 1:** Catalog + search (trains, schedules, search API + UI).
3. **Phase 2:** Seats, holds, booking, PNR, simulated cash.
4. **Phase 3:** e-ticket + QR, cancellation.
5. **Phase 4:** Roles/auth hardening, admin management, staff validation.
6. **Phase 5:** Polish, NFR verification, demo data, docs.

Each phase ends with `npm test` + `npm run typecheck` green and updated docs (AGENTS.md §7–§8).
