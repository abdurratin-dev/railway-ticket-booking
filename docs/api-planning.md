# ParcelPro — API Module Planning & Payment Integration

Status: **PROPOSAL — awaiting approval.**
Full REST surface for `/api/v1`. Module ownership: each module = `route → controller → service → model` (architecture §5); routes below declare only path + middleware.

## 1. Conventions

- **Envelope:** success `{ success: true, message, data }`; error `{ success: false, message }` (already implemented by `globalErrorHandler`). Errors: 400 validation, 401 unauthenticated, 403 role/branch, 404 not found/not yours, 409 conflict (bad transition, double pay), 429 rate limit, 500 unexpected.
- **Auth:** session cookie (Better Auth) via same-origin proxy; `/api/auth/*` is Better Auth's handler, not ours.
- **Pagination:** `?page=1&limit=20` (data volume is small); lists return `{ items, total, page, limit }`.
- **Roles in table:** `Pub` public, `Cus` customer, `Op` operator (branch-scoped), `Adm` admin.
- **No business logic in handlers** — table describes intent; rules live in services.

## 2. Public module (`modules/tracking`, `modules/pricing`, `modules/branches` read)

| Method | Path                                    | Role | Purpose                                                                                                              |
| ------ | --------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------- |
| GET    | `/branches?search=&division=&district=` | Pub  | active branches only (map/search, brief §6.1)                                                                        |
| GET    | `/tracking/:trackingId`                 | Pub  | sanitized timeline (auth §8); rate-limited                                                                           |
| POST   | `/fee-quote`                            | Pub  | `{originBranchId, destinationBranchId, weightKg}` → `{deliveryCharge, breakdown}` — same `lib/pricing.ts` as booking |

## 3. Customer module (`modules/parcels`)

| Method | Path                             | Role | Purpose                                                                                                                                                     |
| ------ | -------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/parcels`                       | Cus  | book: validates branches active, computes `deliveryCharge` snapshot, creates parcel (`isPaid: false`; prepaid → pending payment record), returns trackingId |
| GET    | `/parcels?status=&search=&page=` | Cus  | own parcels only                                                                                                                                            |
| GET    | `/parcels/:id`                   | Cus  | own parcel + history (full, unlike public view)                                                                                                             |
| POST   | `/parcels/:id/cancel`            | Cus  | T9 (only while `booked`)                                                                                                                                    |
| POST   | `/parcels/:id/pay`               | Cus  | initiate/resume SSLCommerz session → `{gatewayUrl}`; 409 if already paid (§4)                                                                               |
| GET    | `/parcels/:id/payment-status`    | Cus  | current payment state (drives "pay now" UI / resume, brief §6.2)                                                                                            |
| GET    | `/me/payments`                   | Cus  | payment history + pending prepaid bookings (Should, §6.2)                                                                                                   |
| PATCH  | `/me/profile`                    | Cus  | name, phone, picture — never role/status (auth §6)                                                                                                          |

## 4. Payment integration architecture (brief §9)

**Gateway:** SSLCommerz, sandbox first. Credentials server-side only.

```mermaid
sequenceDiagram
    participant C as Customer browser
    participant W as Web app
    participant A as API
    participant G as SSLCommerz
    C->>W: confirm booking (prepaid)
    W->>A: POST /parcels/:id/pay
    A->>G: create session (amount = deliveryCharge, BDT, unique tran_id)
    G-->>A: session keys
    A-->>W: {gatewayUrl}
    W->>G: redirect, customer pays (or abandons)
    G->>A: IPN POST /payments/sslcommerz/ipn (async)
    C->>W: return URL → W calls A: POST /payments/sslcommerz/validate {val_id}
    A->>G: validation API call (server-to-server, verify amount+status)
    G-->>A: verified result
    A->>A: idempotent payment upsert (§4.3)
```

**Rules and how they're met:**

1. **Abandoned payment keeps the booking, pay later without double booking (§9)** — the parcel is created at booking regardless; unpaid prepaid stays `booked` with a `pending` payment. `POST /parcels/:id/pay` creates a _new_ gateway session for the same parcel (old failed attempts remain as audit rows). No second parcel is ever created.
2. **Never charged twice (§9)** — partial unique index: at most one `success` `online_gateway` payment per parcel (database-schema §2); `pay` returns 409 when `isPaid`.
3. **Paid only after gateway confirmation (§9)** — `isPaid = true` is set exclusively by the validated server-to-server result (validation API response or authentic IPN), never by the browser return URL.
4. **Not fooled by altered/repeated notifications (§9)** — the IPN/validate handler: (a) ignores IPN body fields, instead calls SSLCommerz **validation API with `val_id`**; (b) checks `store_passwd` signature, `amount === deliveryCharge`, `currency === BDT`, `tran_id` maps to our parcel; (c) upserts keyed on `gatewayTransactionId` — replays are no-ops (conditional update; 200 returned to gateway). Amount mismatch → logged, payment stays `failed`, security alert.
5. **Refunds** — out of scope (§11): a cancelled prepaid parcel gets an admin-visible flag "refund due (manual)"; `refunded` enum value reserved.
6. **COD payments** — no gateway: created by T6 at delivery with `collectedCash` (parcel-workflow §2). Delivery is rejected if cash < due.
7. **Management visibility (§9)** — every attempt is a row: admin payment monitoring lists online payments (all statuses) and COD collections with branch/date filters.

**Open dependency:** sandbox `store_id/store_passwd` (arch #7). Return URL must be allow-listed in the gateway dashboard.

## 5. Operator module (`modules/parcels` actions + `modules/dashboard`)

| Method | Path                                            | Role | Purpose                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------ | ----------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/operator/dashboard`                           | Op   | branch counters + COD collected today (parcel-workflow §3)                                                                                                                                                                                                                                                                                                                                                    |
| GET    | `/operator/parcels?view=&status=&search=&page=` | Op   | view ∈ at_branch, incoming, booked_here, destined_here — always scoped to own branch                                                                                                                                                                                                                                                                                                                          |
| GET    | `/operator/parcels/:id`                         | Op   | parcel + full history; must touch own branch                                                                                                                                                                                                                                                                                                                                                                  |
| POST   | `/operator/parcels/:id/actions`                 | Op   | single state-machine endpoint: `{action, notes?, failureReason?, collectedCash?}` where action ∈ receive_at_origin, send_to_destination, receive_incoming, mark_out_for_delivery, confirm_delivery, record_failure, retry_delivery → applies T1–T8 with all checks. One authorization path, one transition table (alternatives: 7 separate endpoints — rejected as duplication; decision recorded for review) |

## 6. Admin module (`modules/users`, `modules/branches`, `modules/parcels`, `modules/payments`, `modules/dashboard`)

| Method             | Path                                                  | Purpose                                                                                                                                      |
| ------------------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| GET                | `/admin/dashboard`                                    | totals: customers, operators, branches, parcels, in-transit, delivered, failed, prepaid revenue, pending prepaid, COD collected (brief §6.4) |
| POST / PATCH / GET | `/admin/branches`, `/admin/branches/:id`              | create/edit; toggle `isActive` (§7.5)                                                                                                        |
| POST               | `/admin/operators`                                    | create operator (role forced, branch must be active)                                                                                         |
| PATCH              | `/admin/operators/:id`                                | reassign branch, suspend/reactivate                                                                                                          |
| GET                | `/admin/users?role=&status=&search=`                  | user management                                                                                                                              |
| PATCH              | `/admin/users/:id/status`                             | suspend/deactivate/reactivate → status + session wipe (auth §3)                                                                              |
| GET                | `/admin/parcels?status=&branchId=&page=`              | oversight (all)                                                                                                                              |
| GET                | `/admin/parcels/:id`                                  | full detail + history                                                                                                                        |
| POST               | `/admin/parcels/:id/cancel`                           | T10                                                                                                                                          |
| GET                | `/admin/payments?method=&status=&branchId=&from=&to=` | online payments + COD collections (§9)                                                                                                       |

## 7. Endpoints explicitly NOT built (brief §11)

SMS/email notifications for parcel updates, bulk booking, refunds API, invoicing, rider/GPS, third-party integrations, route optimization. Password-reset email is the only transactional email (arch #6).

## 8. Module build order (matches roadmap)

1. `branches` (exists — harden) + `pricing` → unlocks public pages;
2. `parcels` booking/read/cancel → customer value;
3. parcel actions state machine → operator value;
4. `payments` → prepaid flow;
5. `users`/`dashboard` → admin;
6. `tracking` sanitization is built with #2 (public tracking is Must).
