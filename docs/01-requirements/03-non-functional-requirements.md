# SRS-3 — Non-Functional Requirements

ID prefix: **NFR**. All apply to the demo deployment unless noted. Numbers marked ❓ need confirmation (tracked in SRS-9).

## 3.1 Performance

| ID      | Requirement                                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | Search results shall render within **2 seconds** p95 for a dataset of ≤ 10k bookings / ≤ 100 trains (demo-scale target ❓ Q-21). |
| NFR-002 | Seat availability updates shall reflect completed bookings immediately (same-session, < 1 s).                                    |
| NFR-003 | QR validation endpoint shall respond within **500 ms** p95.                                                                      |
| NFR-004 | The app shall support at least **50 concurrent demo users** without degradation (target ❓ Q-21).                                |

## 3.2 Reliability & Data Integrity

| ID      | Requirement                                                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-005 | Seat booking shall be atomic: concurrent requests for the same seat shall result in **exactly one** success (mechanism — AGENTS.md D9/Q-22).       |
| NFR-006 | The system shall not lose confirmed bookings; booking records are persisted before confirmation is shown to the user.                              |
| NFR-007 | Expired holds and cancelled bookings shall be released deterministically (job/interval approach undecided — Q-23).                                 |
| NFR-008 | The backend shall gracefully handle MongoDB unavailability: fail fast at startup and return structured 503s at runtime, never crash-loop silently. |

## 3.3 Security

| ID      | Requirement                                                                                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-009 | All traffic in the demo shall be served over HTTPS in deployed environments (local dev exempt).                                                                     |
| NFR-010 | Passwords shall be hashed (bcrypt/argon2); no plaintext or reversible storage (AGENTS.md §5).                                                                       |
| NFR-011 | Authentication and authorization enforced on every non-public endpoint; IDOR protection on booking access (customer A must not read customer B's booking — AC-024). |
| NFR-012 | Rate limiting on auth and search endpoints (specific limits ❓ Q-24).                                                                                               |
| NFR-013 | No secrets in client bundles, logs, or error responses (AGENTS.md §5, §9).                                                                                          |
| NFR-014 | Input validation and NoSQL-injection-safe query construction on every endpoint (AGENTS.md §5).                                                                      |

## 3.4 Usability & Accessibility

| ID      | Requirement                                                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------- |
| NFR-015 | Core booking flow shall be usable on mobile-width viewports (Tailwind responsive layouts).                                |
| NFR-016 | Key flows (search → book → ticket) shall be completable without training; labels are plain-language (no internal jargon). |
| NFR-017 | Accessibility target: keyboard-navigable forms, labeled inputs, sufficient contrast (WCAG 2.1 AA aspirational ❓ Q-25).   |
| NFR-018 | Error messages shall state what went wrong and how to recover (no raw stack traces — AGENTS.md §5).                       |

## 3.5 Maintainability & Extensibility

| ID      | Requirement                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| NFR-019 | Payment integration point shall allow adding a gateway behind a stable interface without changing booking state logic (FR-017). |
| NFR-020 | `npm run typecheck` and `npm test` pass with zero errors (AGENTS.md §3, §7).                                                    |
| NFR-021 | Code follows AGENTS.md naming/structure; no `any`, strict TS.                                                                   |
| NFR-022 | Architecture decisions recorded in `docs/adr/` once scaffolding begins (AGENTS.md §8).                                          |

## 3.6 Compatibility & Deployment

| ID      | Requirement                                                                        |
| ------- | ---------------------------------------------------------------------------------- |
| NFR-023 | Supported browsers (latest 2 versions of Chrome/Firefox/Edge/Safari ❓ Q-26).      |
| NFR-024 | Runs locally with a documented setup: `README.md` + `.env.example` (AGENTS.md §9). |
| NFR-025 | Deployment target and environment strategy TBD (AGENTS.md D12 / Q-27).             |

## 3.7 Data & Compliance (demo-level)

| ID      | Requirement                                                                                                |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| NFR-026 | Demo data shall be clearly synthetic; no real personal data in seeds.                                      |
| NFR-027 | Personal data collected limited to declared fields (Q-09); retention/deletion policy for bookings ❓ Q-28. |
| NFR-028 | Audit-relevant changes (cancellations, status changes) shall be timestamped (full audit log ❓ Q-29).      |
