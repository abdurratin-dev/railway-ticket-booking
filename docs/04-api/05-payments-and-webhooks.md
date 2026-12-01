# API-5 — Payments & Webhooks (SSLCOMMERZ + Simulated Cash)

Gateway: **SSLCOMMERZ** (AGENTS.md D10, decided). Adapter boundary: ARC-7. Flow: ARC-4 §4.4.

## `POST /bookings/{pnr}/pay` — simulated cash payment (FR-015, MVP)

|      |                            |
| ---- | -------------------------- |
| Auth | Bearer (`customer`, owner) |

**Request body**

| Field    | Type   | Req | Validation                    |
| -------- | ------ | --- | ----------------------------- |
| `method` | string | ✓   | must equal `"simulated_cash"` |

**Server-side:** records `payments` doc (status `paid`, method `simulated_cash`), transitions booking `pending → confirmed` state-guarded (idempotent — repeat call returns same result, EC-020).

**Responses**

| Status | Body                                                                         |
| ------ | ---------------------------------------------------------------------------- |
| 200    | `Booking` with `status: "confirmed"`, `payment` summary, `ticketReady: true` |
| 401    | `TOKEN_INVALID` / 403 `NOT_OWNER`                                            |
| 404    | `BOOKING_NOT_FOUND`                                                          |
| 409    | `ILLEGAL_TRANSITION` (already confirmed/cancelled/expired)                   |
| 422    | `VALIDATION_ERROR`-alt for bad method → 400                                  |

## `POST /payments/sslcommerz/initiate` — start online payment (FR-017)

|          |                                                                                                |
| -------- | ---------------------------------------------------------------------------------------------- |
| Auth     | Bearer (`customer`, owner)                                                                     |
| Gated by | env presence of SSLCOMMERZ credentials; if absent → 503 `GATEWAY_NOT_CONFIGURED` (Q-40 timing) |

**Request body:** `{ "pnr": string }` ✓.

**Server-side:** creates payment intent (amount snapshot, `tranId`), calls SSLCOMMERZ session API (server-to-server, credentials never leave backend), stores session ref; booking `pending → confirming`.

**Responses**

| Status          | Body                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| 200             | `{ pnr, paymentId, redirectUrl, expiresAt }` (client redirects browser)    |
| 401 / 403 / 404 | as booking endpoints                                                       |
| 409             | `ILLEGAL_TRANSITION` (not `pending`)                                       |
| 502             | `GATEWAY_ERROR` (session creation failed; booking stays `pending`, EC-022) |
| 503             | `GATEWAY_NOT_CONFIGURED`                                                   |

## `POST /payments/sslcommerz/ipn` — webhook (ARC-4 P-1…P-5)

|               |                                                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Auth          | **No bearer.** Untrusted inbound: schema-validated, then **out-of-band verified** via SSLCOMMERZ validation API (`valId` + amount + store creds) |
| Content types | `application/x-www-form-urlencoded` (gateway default) and `application/json`                                                                     |
| Rate limit    | 120/min (Q-24)                                                                                                                                   |

**Payload** (⏳ Q-42 — verify exact field names against official docs)

| Field      | Type   | Req | Notes                                    |
| ---------- | ------ | --- | ---------------------------------------- |
| `tranId`   | string | ✓   | maps to our `paymentId`/`pnr`            |
| `valId`    | string | ✓   | validation key sent to gateway validator |
| `amount`   | number | ✓   | must equal intent amount (BR-018)        |
| `status`   | string | ✓   | gateway status (`VALID`, `FAILED`, …)    |
| `currency` | string | ✓   | must match intent (Q-32)                 |

**Processing:** validation API round-trip → if VALID + amount OK: payment `paid`, booking `confirming → confirmed` (conditional/idempotent, P-2); ack fast (<1s, P-8); reconciliation worker covers missed IPNs (ARC-6 §6.8).

**Responses**

| Status | Body                                                             |
| ------ | ---------------------------------------------------------------- |
| 200    | `{ received: true }` (ack to gateway)                            |
| 400    | `VALIDATION_ERROR`                                               |
| 422    | `AMOUNT_MISMATCH` (flagged for review, **never auto-confirm**)   |
| 502    | `GATEWAY_ERROR` (validation API unreachable; gateway will retry) |

## `GET /payments/{paymentId}` — payment status (polling after redirect)

|      |                         |
| ---- | ----------------------- |
| Auth | Bearer (owner or admin) |

**Responses:** 200 `Payment` · 401/403 · 404 `PAYMENT_NOT_FOUND`.

**Payment schema:** `{ id, pnr, method: "simulated_cash"|"sslcommerz", status: "initiated"|"paid"|"failed"|"refunded"|"refunding", amount, currency, gatewayRef?, createdAt, paidAt?, failureReason? }`.

> Browser return URLs (`/bookings/{pnr}/pay/result`) are **frontend pages** that poll this endpoint — they never confirm payment (P-1).

## Refunds

| Endpoint                                           | Status                                                  | Notes                                                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `POST /admin/payments/{paymentId}/refunds` (admin) | ⏳ **Q-41** — design pending SSLCOMMERZ refund API flow | Request body: `{ amount?, reason }`. Response: 200 `Payment` (status `refunding`/`refunded`) · 409 if already refunded |
| Refund on customer cancellation                    | computed by cancellation service (API-6)                | demo: record-only; live: gateway refund call                                                                           |

Refund policy parameters (fee, window) are **Q-17 — must not be invented**.
