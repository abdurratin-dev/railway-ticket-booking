# ARC-4 — Booking and Payment Flow

Covers: seat holds, booking state machine, simulated cash (MVP), and **SSLCOMMERZ** online payment (decided — AGENTS.md D10).

## 4.1 Booking state machine

⏳ Proposed; exact states pending **Q-04** sign-off. Structure follows BR-010–BR-014.

```mermaid
stateDiagram-v2
    [*] --> pending: create booking<br/>(seats held)
    pending --> confirming: payment initiated<br/>(SSLCOMMERZ session created)
    confirming --> confirmed: payment validated<br/>(simulated cash or IPN valid)
    confirming --> failed: gateway failed/cancelled<br/>(EC-022)
    pending --> expired: hold timeout<br/>(EC-002)
    failed --> pending: retry payment
    confirmed --> cancelled: cancellation allowed<br/>(Q-17 policy)
    expired --> [*]
    cancelled --> [*]
    confirmed --> [*]: journey completed
```

**Transition rules (BR-011):** every transition goes through one service function that (a) validates the source state, (b) applies a **conditional update** on `(pnr, currentState)` or a Mongo transaction, (c) records an audit timestamp. Illegal transitions → 409/422, never silent.

- `pending` ⇒ seats held (BR-006), fare snapshot stored (BR-008).
- `confirmed` ⇒ PNR issued/active, ticket + QR renderable (BR-019).
- Cancellation releases seats **atomically with** the status change (BR-013).

## 4.2 End-to-end booking sequence (create → pay → ticket)

```mermaid
sequenceDiagram
    participant U as Customer
    participant W as Next.js
    participant API as Express API
    participant DB as MongoDB
    participant G as SSLCOMMERZ (sandbox)

    U->>W: search + select train/date/seats
    W->>API: GET /api/v1/search (availability)
    API-->>W: results with seat availability
    U->>W: choose seats, enter passengers
    W->>API: POST /api/v1/bookings
    API->>API: validate (D6) + server-side fare calc (BR-018)
    API->>DB: atomic seat lock (D9/Q-22) + create booking pending + PNR
    alt seat already taken (EC-001)
        API-->>W: 409 SEAT_UNAVAILABLE
    else success
        API-->>W: 201 { pnr, fare, expiresAt }
    end

    U->>W: choose payment method
    alt simulated cash (MVP)
        W->>API: POST /api/v1/bookings/:pnr/pay { method: cash_simulated }
        API->>DB: payment = paid(demo), booking pending→confirmed
        API-->>W: 200 { confirmed }
    else SSLCOMMERZ
        W->>API: POST /api/v1/payments/sslcommerz/initiate { pnr }
        API->>DB: create payment intent (amount snapshot)
        API->>G: create session (server-to-server, store creds)
        G-->>API: gatewayPageURL
        API-->>W: { redirectUrl }
        W->>U: redirect to SSLCOMMERZ checkout
        Note over U,G: customer pays (card/bKash/Nagad/etc.)
        G->>API: return URL + IPN callback
        API->>G: validation API call (verify val_id + amount)
        G-->>API: VALID / FAILED
        API->>DB: idempotent: payment recorded, booking confirming→confirmed
        API-->>U: redirect back to /bookings/:pnr (confirmed)
    end
    Note over API: issue ticket + QR on confirmation (FR-019/020)
```

## 4.3 Seat hold & expiry (FR-009/010, BR-004/006)

| Concern                       | Design                                                                                                                                                     | Pending                          |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Atomicity                     | Prefer **conditional update** (`findOneAndUpdate` on seat-state document, single-doc atomicity) over multi-doc transactions for demo scale; document why   | D9/Q-22                          |
| Hold creation                 | Booking creation locks seats with `holdExpiresAt` in one conditional op; failure ⇒ 409 (EC-001)                                                            | —                                |
| Expiry                        | Lazy check on read **+** periodic in-process sweep (`setInterval`) marking `pending` bookings past `expiresAt` as `expired` and releasing seats            | Q-06/Q-23 (duration + mechanism) |
| Payment after expiry (EC-003) | Payment validation checks booking is still `pending` and unexpired; else → gateway refund/void path or `failed` (requires SSLCOMMERZ refund policy — Q-41) | Q-04                             |

## 4.4 SSLCOMMERZ integration flow (decided gateway)

**Nature of integration:** redirect-based hosted checkout + server-side session creation + **IPN (instant payment notification) callback** + **server-side validation API call**. Store credentials (`SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`) live only in backend env (AGENTS.md §9).

```mermaid
sequenceDiagram
    participant API as Express /payments module
    participant G as SSLCOMMERZ
    participant DB as MongoDB
    participant W as Customer browser

    rect rgb(240,248,255)
    Note over API,G: 1. Initiate
    W->>API: POST /payments/sslcommerz/initiate { pnr }
    API->>DB: payment intent = initiated (amount, currency, pnr)
    API->>G: create payment session (amount, tranId = pnr/paymentId, success/fail/cancel URLs, IPN URL)
    G-->>API: session id + gatewayPageURL
    API-->>W: redirectUrl
    end

    rect rgb(255,245,238)
    Note over W,G: 2. Customer pays on hosted page
    W->>G: checkout (card / mobile wallet / internet banking)
    end

    rect rgb(240,255,240)
    Note over G,DB: 3. Notification (may arrive in any order / duplicates)
    G->>API: browser return URL (success/fail/cancel) - UX only, NOT trusted
    G->>API: IPN callback (transId, valId, amount, status)
    API->>G: validation API: verify valId + amount + store creds
    G-->>API: VALID (or INVALID/FAILED)
    alt VALID and amount matches intent (BR-018)
        API->>DB: idempotent upsert: payment paid (first write wins)
        API->>DB: booking pending→confirmed (state-guarded)
        API-->>G: 200 OK ack
    else INVALID / amount mismatch
        API->>DB: payment flagged for review (never auto-confirm)
        API-->>G: 4xx/5xx
    end
    end
```

### SSLCOMMERZ design rules

| #   | Rule                                                                                                                                  | Rationale                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| P-1 | **Never trust the browser return URL.** Only a successful _validation API_ response confirms payment.                                 | Return URL is forgeable (EC-026-analog) |
| P-2 | **Idempotent handling:** IPN may repeat/out-of-order; confirm-at-most-once via state-guarded update (`pending→confirmed` conditional) | BR-017, NFR                             |
| P-3 | **Amount check:** validated amount must equal our server-computed intent amount                                                       | BR-018                                  |
| P-4 | **tranId** encodes our `paymentId`/`pnr`; map back without trusting client fields                                                     | Traceability                            |
| P-5 | IPN endpoint is public but rate-limited + payload-validated; failures retried by gateway                                              | Availability                            |
| P-6 | All gateway calls behind a **`PaymentGateway` interface** (ARC-7) so SSLCOMMERZ is swappable and mockable in tests                    | FR-017                                  |
| P-7 | Store credentials + IPN secret in env only; never logged                                                                              | AGENTS.md §5                            |
| P-8 | Webhook/return handlers must respond fast (<1s); heavy work queued/async                                                              | Gateway timeouts                        |

⏳ **Open for SSLCOMMERZ:** exact endpoint URLs & payload fields (verify against current official docs at implementation time), currency (Q-32 — SSLCOMMERZ is primarily **BDT**; confirm), sandbox store provisioning (Q-42), refund/cancellation flow (Q-41), whether SSLCOMMERZ ships in MVP or phase 2 (Q-40).

## 4.5 Simulated cash payment (MVP, FR-015)

```mermaid
sequenceDiagram
    participant U as Customer
    participant API as Express API
    participant DB as MongoDB
    U->>API: POST /bookings/:pnr/pay { method: simulated_cash }
    API->>API: auth + ownership + booking state = pending
    API->>DB: insert payment { method: simulated_cash, status: paid, amount: snapshot }
    API->>DB: booking pending→confirmed (conditional update)
    API-->>U: 200 { pnr, status: confirmed, ticketUrl }
    Note over API: UI must label this "DEMO - no real money" (FR-015)
```

- Shares the **same payment-record schema and confirmation service** as SSLCOMMERZ — only the adapter differs (BR-016).
- Simulated cash bypasses the gateway adapter entirely but writes the same `payments` collection shape, keeping reporting uniform.

## 4.6 Cancellation flow (FR-023–026)

```mermaid
flowchart LR
    R[POST /bookings/:pnr/cancel] --> CK{policy check<br/>window/fee Q-17}
    CK -->|not allowed| REJ[409 POLICY_REJECTED]
    CK -->|allowed| TX["atomic: booking→cancelled<br/>+ release seats (BR-013)"]
    TX --> RF{payment method?}
    RF -->|simulated cash| N["refund recorded as demo entry<br/>(policy Q-17)"]
    RF -->|SSLCOMMERZ paid| G["gateway refund request<br/>(Q-41 - refund API flow)"]
    N --> OK[200 cancelled + refund summary]
    G --> OK
```

- Race: user + admin cancel simultaneously ⇒ conditional update, loser gets 409 (EC-029).
- Refund parameters (fee %, window) are **Q-17 product decisions — not implemented until answered**.

## 4.7 Ticket issuance & QR (FR-019–022)

- On `confirmed`, ticket data = projection of booking + trip; **QR payload design pending Q-14** (recommended: short signed token or PNR-only + server lookup; never embed mutable state in the QR).
- QR rendered client-side from ticket data (Q-15) but **validated server-side** against DB state (AC-020).
- Re-download/print = same projection (AC-021).
