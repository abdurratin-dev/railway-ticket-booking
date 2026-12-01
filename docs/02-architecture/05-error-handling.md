# ARC-5 — Error Handling

## 5.1 Principles

1. **Single envelope** for every non-2xx response (AGENTS.md §6, FR-040).
2. Errors are **typed** in code (error classes/codes), rendered to the envelope in one place (Express error middleware).
3. **Never leak internals** to clients in production: no stack traces, no Mongo errors, no gateway payloads (AGENTS.md §5).
4. Client code parses the envelope generically; feature-specific messages come from the `code`.

## 5.2 Envelope

```json
{
  "error": {
    "code": "SEAT_UNAVAILABLE",
    "message": "The selected seat is no longer available.",
    "details": [{ "field": "seats", "issue": "..." }]
  }
}
```

- `code`: stable, UPPER_SNAKE, defined in `packages/contracts` (shared — B-3).
- `details`: optional; only field-level validation info (Zod issues), safe to expose.
- Success responses: resource DTO directly (no `{ data: ... }` wrapper — ⏳ confirm, A-2 in ARC-9).

## 5.3 Error taxonomy & HTTP mapping

```mermaid
flowchart TB
    subgraph Domain["Domain errors (thrown in services)"]
        E_VALIDATION["ValidationError (Zod)"] --> H400[400 BAD_REQUEST]
        E_AUTH["UnauthenticatedError"] --> H401[401]
        E_FORBIDDEN["ForbiddenError / ownership"] --> H403[403]
        E_NOTFOUND["NotFoundError"] --> H404[404]
        E_CONFLICT["ConflictError<br/>SEAT_UNAVAILABLE, PNR_EXISTS, ILLEGAL_TRANSITION"] --> H409[409]
        E_POLICY["PolicyError<br/>CANCELLATION_WINDOW"] --> H409b[409 / 422]
        E_GW["PaymentError<br/>GATEWAY_INVALID, AMOUNT_MISMATCH"] --> H422[422 / 502]
    end
    subgraph Infra["Infrastructure errors"]
        E_DB["Mongo down / timeout"] --> H503[503 SERVICE_UNAVAILABLE]
        E_UNEXP["Unexpected throw"] --> H500[500 INTERNAL]
    end
    H400 & H401 & H403 & H404 & H409 & H409b & H422 & H503 & H500 --> MIDDLE["error middleware<br/>map → envelope + log"]
    MIDDLE --> ENV[JSON envelope to client]
```

| Error class      | Raised where                | HTTP    | Example codes                                             |
| ---------------- | --------------------------- | ------- | --------------------------------------------------------- |
| Validation       | middleware (D6 schema fail) | 400     | `VALIDATION_ERROR` (+`details`)                           |
| Unauthenticated  | auth middleware             | 401     | `TOKEN_INVALID`, `TOKEN_EXPIRED`                          |
| Forbidden        | rbac / ownership            | 403     | `FORBIDDEN`                                               |
| Not found        | services                    | 404     | `BOOKING_NOT_FOUND`, `TRAIN_NOT_FOUND`                    |
| Conflict / state | services (BR-011)           | 409     | `SEAT_UNAVAILABLE`, `ILLEGAL_TRANSITION`, `DUPLICATE_PNR` |
| Policy           | cancellations               | 409/422 | `CANCELLATION_WINDOW` (Q-17)                              |
| Payment          | payments module             | 422/502 | `PAYMENT_INVALID`, `AMOUNT_MISMATCH`                      |
| Unavailable      | DB/gateway outage           | 503     | `SERVICE_UNAVAILABLE` (AC-036)                            |
| Unexpected       | anywhere (safety net)       | 500     | `INTERNAL_ERROR` (generic msg in prod)                    |

## 5.4 Layer responsibilities

| Layer             | Responsibility                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Route validators  | Reject bad input **before** services run (400 + `details`)                                                  |
| Services          | Throw domain errors; never format HTTP responses themselves                                                 |
| Repositories      | Translate Mongo errors (duplicate key → Conflict, cast → Validation); never swallow                         |
| Error middleware  | Map error class → status + envelope; log with request ID; redact secrets; hide stack in prod                |
| `api-client` (FE) | Parse envelope → typed `ApiError`; 401 ⇒ attempt refresh once then logout; 409 seat ⇒ re-fetch availability |
| UI                | Render `message` inline; map known codes to friendly copy; generic fallback                                 |

## 5.5 Logging & observability (demo-level)

- Structured logs (JSON) with: timestamp, requestId, method, path, status, errorCode, duration. **No** tokens/passwords/full payment payloads (AGENTS.md §5).
- Payment events logged at `info` with `paymentId` + outcome only — sufficient to debug IPN issues in sandbox.
- Full audit log for admin actions = **Q-29** (open); minimum viable: log admin mutations with actor ID.
