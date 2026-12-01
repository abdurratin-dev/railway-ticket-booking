# API-4 — Booking & Reservation Endpoints

State machine, holds, and atomicity: ARC-4. Terminology ("trip") ⏳ Q-11.

## `POST /bookings` — create booking (FR-011–014)

|             |                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------- |
| Auth        | Bearer (`customer`) — guest booking ⏳ Q-03: if allowed, this endpoint accepts untrusted input but returns PNR only |
| Idempotency | Seat atomicity + optional `Idempotency-Key` header ⏳                                                               |

**Request body**

| Field                    | Type     | Req | Validation                                                               |
| ------------------------ | -------- | --- | ------------------------------------------------------------------------ |
| `trainId`                | string   | ✓   | valid ObjectId, train exists                                             |
| `date`                   | ISO date | ✓   | ≥ today, schedule active (BR-002)                                        |
| `origin` / `destination` | string   | ✓   | station codes, ≠, part of train route                                    |
| `seats`                  | array    | ✓   | length 1…N (BR-005, N ⏳ Q-07); each `{ coachCode, seat }`; all distinct |
| `passengers`             | array    | ✓   | same length as `seats`, 1:1 pairing by index                             |
| `passengers[].name`      | string   | ✓   | 2–100 chars (other fields ⏳ Q-09)                                       |

**Server-side (never from client):** fare computed (BR-018), hold acquired atomically, PNR generated (BR-015), expiry set (Q-06).

**Responses**

| Status | Body                                                                                                                 |
| ------ | -------------------------------------------------------------------------------------------------------------------- |
| 201    | `BookingPending { pnr, status: "pending", fare: { amount, currency }, holdExpiresAt, seats, passengers, createdAt }` |
| 400    | `VALIDATION_ERROR`                                                                                                   |
| 401    | `TOKEN_INVALID`                                                                                                      |
| 409    | `SEAT_UNAVAILABLE` (any seat lost race — AC-008), `SEAT_LIMIT_EXCEEDED` (400-alt; use 400)                           |
| 422    | `INVALID_ROUTE` (origin/destination not on train)                                                                    |
| 429    | `RATE_LIMITED`                                                                                                       |

**Errors:** 400, 401, 409, 422, 429.

## `GET /bookings` — list own bookings

|      |                                                               |
| ---- | ------------------------------------------------------------- |
| Auth | Bearer (`customer` = own only; `admin` sees all with filters) |

**Query:** `status` (enum, optional), `limit`, `offset`.

**Responses:** 200 `{ items: BookingSummary[], meta }` · 401.

**BookingSummary:** `{ pnr, status, trainNumber, date, origin, destination, seatCount, totalAmount, currency, createdAt }`.

## `GET /bookings/{pnr}` — booking detail (FR-014)

|      |                                             |
| ---- | ------------------------------------------- |
| Auth | Bearer; ownership enforced (BR-023, AC-024) |

**Responses**

| Status | Body                                                                     |
| ------ | ------------------------------------------------------------------------ |
| 200    | `Booking` (below)                                                        |
| 401    | `TOKEN_INVALID`                                                          |
| 403    | `NOT_OWNER` (non-owner, non-admin)                                       |
| 404    | `BOOKING_NOT_FOUND` (uniform response for wrong-owner vs missing — Q-38) |

**Booking schema**

| Field                    | Type             | Notes                                                                             |
| ------------------------ | ---------------- | --------------------------------------------------------------------------------- |
| `pnr`                    | string           | immutable (BR-015)                                                                |
| `status`                 | enum             | `pending\|confirming\|confirmed\|failed\|expired\|cancelled` (ARC-4 §4.1 ⏳ Q-04) |
| `train`                  | object           | `{ id, number, name }`                                                            |
| `journey`                | object           | `{ origin, destination, date, departureTime, arrivalTime, dayOffset }`            |
| `seats`                  | array            | `{ coachCode, seat }`                                                             |
| `passengers`             | array            | `{ name, coachCode, seat }` (+Q-09 fields)                                        |
| `fare`                   | object           | `{ amount, currency, breakdown? }` snapshot (BR-008)                              |
| `payment`                | object \| null   | `{ method, status, amount }` summary                                              |
| `holdExpiresAt`          | RFC 3339 \| null | while `pending`                                                                   |
| `createdAt`, `updatedAt` | RFC 3339         |                                                                                   |
| `cancellation`           | object \| null   | `{ cancelledAt, reason, refundAmount }`                                           |

## Seat hold semantics (no dedicated endpoint)

- Holds are created **only** by `POST /bookings` and released by expiry (ARC-4 §4.3), payment confirmation, or cancellation.
- Rationale: a separate `hold` endpoint doubles state transitions; the booking _is_ the hold. (Documented deviation from typical e-commerce hold APIs.)

## Related endpoints

- Pay → `POST /bookings/{pnr}/pay` (API-5)
- Cancel → `POST /bookings/{pnr}/cancel` (API-6)
- Ticket → `GET /bookings/{pnr}/ticket` (API-6)
