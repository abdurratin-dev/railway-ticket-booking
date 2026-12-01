# ARC-3 — Authentication and Authorization Flow

⏳ **Depends on D4 (JWT vs session) and Q-03 (account model).** This document proposes the recommended design: **stateless JWT (short-lived access + rotating refresh token)** — chosen because the API must be horizontally scalable (ARC-1 §1.5) and works with the planned demo deploy. Final approval required before implementation.

## 3.1 Roles

Three roles from SRS-1: `customer`, `staff`, `admin`. Role model details (multi-role accounts? staff permissions?) are Q-02 — until answered, architecture assumes **single role per user**, stored on the user record and embedded in token claims.

## 3.2 Registration & login

```mermaid
sequenceDiagram
    participant U as Browser (Next.js)
    participant API as Express API
    participant DB as MongoDB

    U->>API: POST /api/v1/auth/register (email, password, name)
    API->>API: Zod validate (D6)
    API->>DB: insert user (password bcrypt/argon2 hashed)
    API-->>U: 201 { user public DTO }

    U->>API: POST /api/v1/auth/login (rate-limited, Q-24)
    API->>DB: lookup user
    API->>API: verify password hash
    API->>API: sign access token (short TTL) + refresh token (longer TTL, opaque/random)
    API-->>U: 200 { accessToken, refreshToken, user }
    Note over U: store access token in memory,<br/>refresh token per D4 storage decision
```

- Passwords: bcrypt/argon2 (AGENTS.md §5). Never logged, never returned.
- Failed login: uniform error + rate limiting; no user-enumeration oracle (Q-38 applies to PNR, same principle here).

## 3.3 Request authentication (middleware chain)

```mermaid
flowchart LR
    R[Request] --> C[cors/helmet/rate-limit]
    C --> A{auth middleware:<br/>verify JWT signature + expiry}
    A -->|invalid/missing| E1[401 UNAUTHENTICATED]
    A -->|valid| P[attach req.user = {id, role, ...}]
    P --> RB{rbac middleware:<br/>role required for this route?}
    RB -->|role mismatch| E2[403 FORBIDDEN]
    RB -->|ok| H[route handler]
    H --> SVC[service layer]
    SVC --> OWN{ownership check:<br/>resource belongs to user?}
    OWN -->|no| E2
    OWN -->|yes / admin| OK[200/201]
```

**Three gates for every protected action:** ① authentication (valid token) → ② authorization (role) → ③ ownership/scoping (resource-level, inside service). AC-024/025/026 test these.

## 3.4 Route protection map (initial; finalize with Q-02)

| Route group                                   | Required role                | Notes                                                             |
| --------------------------------------------- | ---------------------------- | ----------------------------------------------------------------- |
| `/auth/*`, public search, train schedule view | none                         | Search rate-limited                                               |
| `/bookings` create/pay/cancel, `/account/*`   | `customer` (or guest — Q-03) | Ownership check in service (BR-023)                               |
| `/tickets/validate` (lookup + verdict)        | `staff` or `admin`           | Also accepts unauthenticated? **No** — Q-02 pending               |
| `/admin/*`                                    | `admin`                      | Train/schedule/user/booking management                            |
| Payment IPN/callback endpoints                | none (public)                | Authenticated by **gateway signature/validation** instead — ARC-4 |

## 3.5 Token lifecycle

```mermaid
stateDiagram-v2
    [*] --> AccessValid: login
    AccessValid --> AccessExpired: TTL exceeded (~15 min ⏳)
    AccessExpired --> AccessValid: POST /auth/refresh (rotating refresh token)
    AccessExpired --> LoggedOut: refresh invalid/reused
    AccessValid --> LoggedOut: logout / user disabled
    LoggedOut --> [*]
```

- **Refresh token rotation:** new refresh token per use; reuse detection ⇒ revoke family (theft mitigation).
- Token payload: `{ sub: userId, role, iat, exp }` — no PII beyond ID; server re-reads authoritative data for sensitive ops.
- Admin role changes take effect at next token refresh (acceptable for demo; note as limitation).
- ⏳ Exact TTLs and refresh storage (cookie httpOnly vs body) → D4 sign-off.

## 3.6 Authorization matrix source of truth

The role/permission matrix (Q-02) must be authored as a **single declarative table** in the shared contracts package (e.g., route → allowed roles), consumed by the RBAC middleware and mirrored in docs — preventing drift between docs and code. Draft matrix lives in SRS-6 BR-023–BR-025; awaiting stakeholder answer.
