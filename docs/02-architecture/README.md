# 02 — Architecture

Architecture documentation for the Railway Ticket Booking System. Complements the SRS in `docs/01-requirements/` and engineering rules in `/AGENTS.md`.

| Doc   | File                                                                             | Contents                                                                      |
| ----- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ARC-1 | [01-system-architecture.md](./01-system-architecture.md)                         | System context, container view, deployment topology (Mermaid)                 |
| ARC-2 | [02-modules-and-boundaries.md](./02-modules-and-boundaries.md)                   | Frontend/backend boundaries, module responsibilities, proposed structure      |
| ARC-3 | [03-auth-and-authorization.md](./03-auth-and-authorization.md)                   | AuthN/AuthZ flow, roles, middleware chain (Mermaid)                           |
| ARC-4 | [04-booking-payment-flow.md](./04-booking-payment-flow.md)                       | Booking state machine, seat hold, simulated cash + SSLCOMMERZ flows (Mermaid) |
| ARC-5 | [05-error-handling.md](./05-error-handling.md)                                   | Error taxonomy, envelope, layer responsibilities                              |
| ARC-6 | [06-module-data-flow.md](./06-module-data-flow.md)                               | End-to-end data flow per use case (Mermaid)                                   |
| ARC-7 | [07-third-party-integrations.md](./07-third-party-integrations.md)               | Integration boundaries: SSLCOMMERZ, QR, future email/SMS                      |
| ARC-8 | [08-scalability-and-maintainability.md](./08-scalability-and-maintainability.md) | Scaling strategy, modularity, technical debt guards                           |
| ARC-9 | [09-risks-and-open-decisions.md](./09-risks-and-open-decisions.md)               | Architectural risk register + unresolved decisions                            |

**Status:** Draft architecture — no code generated. Decisions marked ⏳ are proposals pending sign-off (see ARC-9). The payment gateway is **SSLCOMMERZ** (decided, AGENTS.md D10).
