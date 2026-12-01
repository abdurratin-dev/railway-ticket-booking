# API-6 — Ticket Management, Cancellation & Refunds (Customer)

## `GET /bookings/{pnr}/ticket` — e-ticket (FR-019–021)

|      |                                 |
| ---- | ------------------------------- |
| Auth | Bearer (owner or admin; AC-024) |

**Responses**

| Status    | Body                                                      |
| --------- | --------------------------------------------------------- |
| 200       | `Ticket` (below)                                          |
| 401 / 403 | as booking endpoints                                      |
| 404       | `BOOKING_NOT_FOUND`                                       |
| 409       | `TICKET_NOT_AVAILABLE` — booking not `confirmed` (BR-019) |

**Ticket schema**

| Field        | Type                                                                   | Notes                                                        |
| ------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| `pnr`        | string                                                                 |                                                              |
| `status`     | enum                                                                   | ticket status mirrors booking (AC-020: cancelled shown here) |
| `train`      | `{ number, name }`                                                     |                                                              |
| `journey`    | `{ origin, destination, date, departureTime, arrivalTime, dayOffset }` |                                                              |
| `passengers` | array `{ name, coachCode, seat }`                                      |                                                              |
| `fare`       | `{ amount, currency }`                                                 |                                                              |
| `qr`         | `{ payload, format: "text" \| "json" }`                                | payload design ⏳ Q-14 — opaque/signed, no PII (BR-021)      |
| `issuedAt`   | RFC 3339                                                               |                                                              |

QR rendering: client-side library ⏳ Q-15; **verification always server-side** (ARC-7 §7.3).

## `GET /bookings/{pnr}/cancellation-estimate` — refund preview (US-012)

|        |                                                                           |
| ------ | ------------------------------------------------------------------------- |
| Auth   | Bearer (owner)                                                            |
| Policy | ⏳ **Q-17** — endpoint shape fixed, numbers driven by config once decided |

**Responses**

| Status      | Body                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| 200         | `{ allowed: boolean, cutoffAt, fee: { amount, currency }, refundAmount: { amount, currency }, reason?: string }` |
| 401/403/404 | as booking endpoints                                                                                             |

- `allowed: false` still returns **200** with `reason` (UI explains before user commits — US-012).

## `POST /bookings/{pnr}/cancel` — cancellation (FR-023–026)

|      |                                                                             |
| ---- | --------------------------------------------------------------------------- |
| Auth | Bearer (owner) — admin variant: `POST /admin/bookings/{pnr}/cancel` (API-7) |

**Request body**

| Field    | Type   | Req | Validation                  |
| -------- | ------ | --- | --------------------------- |
| `reason` | string | ✗   | ≤ 500 chars (codes ⏳ Q-18) |

**Server-side:** policy check (Q-17) → atomic booking `confirmed → cancelled` + seat release (BR-013) + refund record (simulated-cash: demo entry; SSLCOMMERZ: gateway refund ⏳ Q-41).

**Responses**

| Status      | Body                                                                         |
| ----------- | ---------------------------------------------------------------------------- |
| 200         | `{ booking: Booking, refund: { amount, currency, method, status } }`         |
| 401/403/404 | as booking endpoints                                                         |
| 409         | `ILLEGAL_TRANSITION` (not confirmed; concurrent cancel already won — EC-029) |
| 422         | `CANCELLATION_WINDOW` (outside allowed window, AC-023)                       |

**Errors:** 401, 403, 404, 409, 422.

## No un-cancel (MVP)

BR-014: cancelled is terminal for customers. Admin reinstatement ⏳ Q-33 — no endpoint specified until decided.
