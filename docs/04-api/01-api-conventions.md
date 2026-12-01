# API-1 — API Conventions

## 1. Base URL & versioning

- Base path: **`/api/v1`** ⏳ (D3 — `/api` alternative pending; all docs assume `/api/v1`).
- All requests/responses are `application/json; charset=utf-8`, **except** the SSLCOMMERZ IPN endpoint which also accepts `application/x-www-form-urlencoded` (ARC-4).
- HTTPS required in deployed environments (NFR-009).

## 2. Authentication

| Scheme                                | Use                                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `Authorization: Bearer <accessToken>` | All authenticated endpoints                                                                                          |
| Refresh token                         | Body of `POST /auth/refresh` only (storage strategy ⏳ D4)                                                           |
| Gateway validation (no bearer)        | `POST /payments/sslcommerz/ipn` — verified via SSLCOMMERZ validation API, never trusted by payload alone (ARC-4 P-1) |

Token TTLs and refresh rotation: ARC-3 (⏳ D4/Q-03).

## 3. Authorization

Three gates (ARC-3 §3.3): authentication → role (RBAC) → ownership/scoping (service-level).

| Role       | Scope                                                  |
| ---------- | ------------------------------------------------------ |
| _public_   | Search, catalog, schedule reads                        |
| `customer` | Own bookings, payments, tickets, cancellation          |
| `staff`    | Ticket verification endpoints                          |
| `admin`    | `/admin/*` + staff powers (assumed; hierarchy ⏳ Q-02) |

UI role gating is cosmetic; the server always enforces (FR-038).

## 4. Request conventions

### Naming

- Resources are plural nouns: `/bookings`, `/trains`, `/stations`.
- Nested only when ownership is strict: `/bookings/{pnr}/ticket`.
- `POST` on a collection creates; `POST` on a sub-resource performs an action (e.g., `/cancel`, `/pay`).
- Query params: `snake_case` or `camelCase`? → **`camelCase`** (`trainId`, `pageSize`) ⏳ confirm in review.

### Validation (⏳ D6 — Zod proposed)

- Every body/query/param validated server-side before services (AGENTS.md §5).
- Failure → **400** with `error.details[] = { field, issue }`.
- Dates: ISO 8601 `YYYY-MM-DD` (date) or full RFC 3339 (timestamps).
- IDs: Mongo ObjectId strings unless noted; **PNR is the public booking reference** (BR-015), format: 8–12 char alphanumeric ⏳ format pending (Q-43).
- Unknown fields in request bodies are **rejected** (strict schemas) to catch client bugs.

### Pagination (⏳ D8 — offset proposed for demo)

- List endpoints accept `limit` (default 20, max 100) and `offset` (default 0).
- Response includes `meta: { total, limit, offset }`.
- Search results use the same `meta`.

### Idempotency

- `POST /bookings` — client double-submit protected by seat atomicity + optional `Idempotency-Key` header ⏳ (proposal, not committed).
- `POST /bookings/{pnr}/pay`, SSLCOMMERZ IPN — **server-side idempotent** (EC-020, BR-017): repeat calls return current state, never double-charge/double-confirm.

## 5. Response conventions

- Success: the resource DTO directly (no wrapper) ⏳ A-2.
- Lists: `{ items: [...], meta: {...} }`.
- Created → `201` with `Location` header where applicable.
- No content → `204`.
- Never return raw Mongo errors or stack traces (AGENTS.md §5).

## 6. Error envelope (FR-040, ARC-5)

```json
{
  "error": {
    "code": "SEAT_UNAVAILABLE",
    "message": "The selected seat is no longer available.",
    "details": [{ "field": "seats", "issue": "coach A seat 12 is booked" }]
  }
}
```

- `code`: stable UPPER_SNAKE identifier (shared in `packages/contracts` — B-3).
- `details`: optional, validation only.

### Canonical status codes

| HTTP | When                                 | Example codes                                               |
| ---- | ------------------------------------ | ----------------------------------------------------------- |
| 400  | Schema/validation failure            | `VALIDATION_ERROR`                                          |
| 401  | Missing/invalid/expired token        | `TOKEN_INVALID`, `TOKEN_EXPIRED`                            |
| 403  | Role or ownership denied             | `FORBIDDEN`, `NOT_OWNER`                                    |
| 404  | Resource absent (or hidden per Q-38) | `BOOKING_NOT_FOUND`                                         |
| 409  | State/inventory conflict             | `SEAT_UNAVAILABLE`, `ILLEGAL_TRANSITION`, `DUPLICATE_EMAIL` |
| 422  | Semantic/policy rejection            | `CANCELLATION_WINDOW`, `AMOUNT_MISMATCH`                    |
| 429  | Rate limited                         | `RATE_LIMITED`                                              |
| 500  | Unexpected (generic message in prod) | `INTERNAL_ERROR`                                            |
| 502  | Gateway upstream failure             | `GATEWAY_ERROR`                                             |
| 503  | DB/dependency down                   | `SERVICE_UNAVAILABLE`                                       |

Full taxonomy: ARC-5 §5.3.

## 7. Rate limiting (⏳ Q-24)

| Endpoint group              | Proposed limit               |
| --------------------------- | ---------------------------- |
| `POST /auth/login`          | 10 / 15 min / IP+email       |
| `GET /search`, availability | 60 / min / IP                |
| IPN webhook                 | 120 / min / gateway IP range |

Exceeded → `429` + `Retry-After` header.

## 8. OpenAPI

`openapi.yaml` (OpenAPI 3.1) is the **machine-readable source of truth** for the endpoint set; the markdown docs explain intent and validation. When they conflict, raise a doc bug — do not silently diverge.
