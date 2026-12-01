# API-2 — Authentication Endpoints

Base: `/api/v1/auth`. Design per ARC-3. Account model ⏳ Q-03; JWT details ⏳ D4.

## `POST /auth/register`

|       |        |
| ----- | ------ |
| Auth  | Public |
| Roles | —      |

**Request body**

| Field      | Type   | Req | Validation                                      |
| ---------- | ------ | --- | ----------------------------------------------- |
| `name`     | string | ✓   | 2–100 chars, trimmed (Q-09 scope: display only) |
| `email`    | string | ✓   | valid email, lowercase, max 254, unique         |
| `password` | string | ✓   | min 8 ⏳ policy, max 72 (bcrypt limit)          |

**Responses**

| Status | Body                                              |
| ------ | ------------------------------------------------- |
| 201    | `UserPublic { id, name, email, role, createdAt }` |
| 400    | `VALIDATION_ERROR` (+`details`)                   |
| 409    | `DUPLICATE_EMAIL`                                 |

**Errors:** 400, 409. Rate limit: standard write limit.

## `POST /auth/login`

|            |                    |
| ---------- | ------------------ |
| Auth       | Public             |
| Rate limit | 10 / 15 min (Q-24) |

**Request:** `email` (✓, valid email), `password` (✓, string).

**Responses**

| Status | Body                                                                              |
| ------ | --------------------------------------------------------------------------------- |
| 200    | `{ accessToken, tokenType: "Bearer", expiresIn, refreshToken, user: UserPublic }` |
| 400    | `VALIDATION_ERROR`                                                                |
| 401    | `INVALID_CREDENTIALS` (uniform — no user enumeration)                             |
| 429    | `RATE_LIMITED`                                                                    |

## `POST /auth/refresh`

|      |                                       |
| ---- | ------------------------------------- |
| Auth | Refresh token in body (⏳ D4 storage) |

**Request:** `refreshToken` (✓, string).

**Responses**

| Status | Body                                                                          |
| ------ | ----------------------------------------------------------------------------- |
| 200    | `{ accessToken, expiresIn, refreshToken }` (rotation — old token invalidated) |
| 401    | `TOKEN_INVALID` / `TOKEN_EXPIRED` / `TOKEN_REUSED` (reuse ⇒ revoke family)    |

## `POST /auth/logout`

|      |                                                        |
| ---- | ------------------------------------------------------ |
| Auth | Bearer (optional — must succeed even with stale token) |

**Responses:** 204 (refresh token revoked). Errors: none by design (idempotent).

## `GET /auth/me`

|      |        |
| ---- | ------ |
| Auth | Bearer |

**Responses:** 200 `UserPublic` · 401 `TOKEN_INVALID`/`TOKEN_EXPIRED`.

---

## Shared schema: `UserPublic`

| Field       | Type                          | Notes              |
| ----------- | ----------------------------- | ------------------ |
| `id`        | string                        | ObjectId           |
| `name`      | string                        |                    |
| `email`     | string                        |                    |
| `role`      | enum `customer\|staff\|admin` | Q-02 model pending |
| `createdAt` | string (RFC 3339)             |                    |

**Not exposed:** password hash, refresh token, internal flags.

## Admin user endpoints (role management) → see API-7 §7.3
