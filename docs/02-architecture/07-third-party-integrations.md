# ARC-7 — Third-Party Integration Boundaries

## 7.1 Integration inventory

| Integration               | Status                      | Direction                       | Boundary                                  |
| ------------------------- | --------------------------- | ------------------------------- | ----------------------------------------- |
| **SSLCOMMERZ** (payments) | **Decided (D10)** — sandbox | Outbound (server) + inbound IPN | `PaymentGateway` adapter interface        |
| QR code generation        | MVP (FR-020)                | In-process library              | thin `qr` utility behind `tickets` module |
| Email/SMS delivery        | Future (Q-08)               | Outbound                        | `Notifier` interface (not implemented)    |
| Railway timetable feeds   | Out of scope (A-02)         | —                               | admin/seed authored data                  |
| Monitoring/APM            | Future (D12)                | Outbound                        | none for demo                             |

**Pattern:** every external system sits behind a **narrow interface owned by our code**; concrete adapters are swappable/mockable. No third-party SDK types leak into services or contracts.

## 7.2 PaymentGateway interface (SSLCOMMERZ behind it)

```
PaymentGateway (interface — conceptual, no code in this phase)
├── createSession(intent) → { gatewayPageURL, sessionRef }   // SSLCOMMERZ adapter
├── validateCallback(notification) → ValidationResult          // SSLCOMMERZ validation API
├── requestRefund(paymentRef, amount) → RefundResult           // Q-41, post-MVP-ish
└── adapters: SimulatedCashGateway | SslCommerzGateway | MockGateway (tests)
```

| Concern          | Rule                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Credentials      | `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` backend env only (AGENTS.md §9); rotated per environment                                                                     |
| Endpoint config  | Base URLs (live/sandbox) from env — never hardcoded, so sandbox↔live is config, not code                                                                                         |
| Verification     | **Always** confirm via validation API (P-1, ARC-4); browser return URL is UX only                                                                                                |
| Idempotency      | Adapter results fed into state-guarded booking updates; duplicate IPN ⇒ no-op (P-2)                                                                                              |
| Testing          | `MockGateway` implements the same interface: unit tests simulate success/fail/duplicate/late IPN without network                                                                 |
| Timeouts         | All gateway HTTP calls bounded (e.g., 10–15s) with explicit timeout errors → 502 envelope, booking stays `pending`/`confirming`                                                  |
| Webhook security | IPN endpoint: validate payload + validation-API round trip; rate-limit; never trust amount from client alone (P-3)                                                               |
| Docs drift       | ⏳ Endpoint URLs/payload fields must be verified against **current official SSLCOMMERZ docs** at implementation (Q-42) — architecture assumes session + IPN + validation pattern |

## 7.3 QR boundary

- **Generation:** inside `tickets` module behind a `qr` utility (library choice Q-15); output = image/data-URL or SVG — decision affects only the ticket view.
- **Payload:** opaque to the scanner UI; format & signing **Q-14** (recommendation: short random/token or PNR + server-side lookup; avoid embedding fare/passenger PII).
- **Verification:** always server-side against `bookings` (ARC-6 §6.6) — the QR is an _identifier_, not a _proof_ (anti-forgery BR-021).

## 7.4 Notifier (future, Q-08)

```
Notifier (interface — NOT implemented in MVP)
└── adapters: ConsoleNotifier (demo) | EmailProvider | SmsProvider
```

- Booking confirmation triggers `notifier.send(ticket)` after state commit; failures must never roll back a booking (async, logged, retry queue later).
- Keeps FF-002 (email/SMS) a config+adapter change, not a booking-flow rewrite.

## 7.5 Boundary rules summary

1. Third-party types stop at the adapter (converted to our domain types immediately).
2. No third-party calls in route handlers or repositories — services call adapters.
3. All adapters: injectable (DI or module factory) so tests substitute mocks.
4. Inbound callbacks (IPN) are untrusted input → schema validation + out-of-band verification (ARC-5 applies).
5. Provider outages degrade gracefully: booking remains in a safe non-confirmed state; customer can retry or use simulated cash (demo resilience).
