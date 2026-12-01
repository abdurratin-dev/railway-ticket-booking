# API-7 — Admin Management & Staff Verification

## 7.1 Stations (admin CRUD)

| Endpoint                      | Method | Body / Notes                                                                                     |
| ----------------------------- | ------ | ------------------------------------------------------------------------------------------------ |
| `/admin/stations`             | GET    | query `q`, `limit`, `offset` → 200 list                                                          |
| `/admin/stations`             | POST   | `{ code (≤8, unique), name, city }` → 201 `Station` · 400 · 409 `DUPLICATE_CODE`                 |
| `/admin/stations/{stationId}` | GET    | 200 / 404                                                                                        |
| `/admin/stations/{stationId}` | PATCH  | partial `{ name?, city? }` → 200 · 400 · 404                                                     |
| `/admin/stations/{stationId}` | DELETE | 204 · 404 · **409 `STATION_IN_USE`** if referenced by schedules/future bookings (BR-026 pattern) |

Auth on all `/admin/*`: Bearer + role `admin` (401/403 otherwise).

## 7.2 Trains (admin CRUD, FR-029)

| Endpoint                  | Method | Notes                                                                                                                          |
| ------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `/admin/trains`           | GET    | paginated list                                                                                                                 |
| `/admin/trains`           | POST   | `{ number, name, trainType?, coaches: [{ coachCode, class?, seats: [{ seat }] }] }` → 201 · 400 · 409 `DUPLICATE_TRAIN_NUMBER` |
| `/admin/trains/{trainId}` | GET    | 200 / 404                                                                                                                      |
| `/admin/trains/{trainId}` | PATCH  | partial update (seat-map changes ⏳ A-05 semantics)                                                                            |
| `/admin/trains/{trainId}` | DELETE | **409 `TRAIN_HAS_BOOKINGS`** if future bookings exist (BR-026 ⏳ Q-34: block vs soft-disable — block assumed)                  |

Validation: seat codes unique within coach; ≥1 coach; times/`HH:MM` on schedules.

## 7.3 Users (admin, FR-032)

| Endpoint                | Method | Notes                                                                                                                 |
| ----------------------- | ------ | --------------------------------------------------------------------------------------------------------------------- |
| `/admin/users`          | GET    | paginated `UserPublic` + `status`; filter `role`                                                                      |
| `/admin/users/{userId}` | GET    | 200 / 404                                                                                                             |
| `/admin/users/{userId}` | PATCH  | `{ role?: enum, status?: "active"\|"disabled" }` → 200 · 400 · 409 `LAST_ADMIN` (cannot demote self/last admin) · 404 |

Role model ⏳ Q-02 — multi-role accounts would widen this schema.

## 7.4 Schedules (admin, FR-030)

| Endpoint                        | Method | Notes                                                                                                                                 |
| ------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/admin/schedules`              | GET    | filter `trainId`, `from`, `to`                                                                                                        |
| `/admin/schedules`              | POST   | `{ trainId, days[], stops[], activeFrom, activeTo }` → 201 · 400 · 409 `SCHEDULE_CONFLICT` (overlap on same train/day — semantics ⏳) |
| `/admin/schedules/{scheduleId}` | PATCH  | times/stops/active range                                                                                                              |
| `/admin/schedules/{scheduleId}` | DELETE | 204 · 409 if trips with bookings exist (BR-028: changes prospective)                                                                  |

Validation: stops ordered, times valid, `activeFrom < activeTo`, station codes exist.

## 7.5 Bookings (admin, FR-031)

| Endpoint                       | Method | Notes                                                                                               |
| ------------------------------ | ------ | --------------------------------------------------------------------------------------------------- |
| `/admin/bookings`              | GET    | filters `status`, `pnr` (exact), `trainId`, `date`, `q` (passenger name), `limit`, `offset`         |
| `/admin/bookings/{pnr}`        | GET    | full `Booking` regardless of owner                                                                  |
| `/admin/bookings/{pnr}/cancel` | POST   | body `{ reason }` (✓, ≤500) → 200 `{ booking, refund }` · 409 · 422 (same rules as customer cancel) |

## 7.6 Payments (admin)

| Endpoint                              | Method | Notes                             |
| ------------------------------------- | ------ | --------------------------------- |
| `/admin/payments`                     | GET    | filters `status`, `method`, `pnr` |
| `/admin/payments/{paymentId}/refunds` | POST   | ⏳ **Q-41** — specified in API-5  |

## 7.7 Seed / reset (FR-034)

|           |                                                                                          |
| --------- | ---------------------------------------------------------------------------------------- |
| Endpoint  | `POST /admin/seed`                                                                       |
| Auth      | Bearer + `admin` **and** env guard (`ALLOW_SEED=true`) — BR-027/Q-35                     |
| Body      | `{ dataset: "demo-small" \| "demo-full" }`                                               |
| Responses | 200 `{ seeded: {...counts} }` · 403 `FORBIDDEN` · 409 `SEED_NOT_ALLOWED` (env guard off) |

Reset semantics/idempotency: AC-029 (documented known state).

## 7.8 Metrics (future — FF-003, Q-19)

`GET /admin/metrics?from&to` — **not specified in OpenAPI** until metric set decided (Q-19).

---

## 7.9 Staff verification (FR-035–037)

### `POST /staff/verifications` — validate ticket

|      |                                                 |
| ---- | ----------------------------------------------- |
| Auth | Bearer, role `staff` or `admin` (assumed; Q-02) |

**Request body** — exactly one of:

| Field       | Type   | Req | Validation                            |
| ----------- | ------ | --- | ------------------------------------- |
| `qrPayload` | string | ✓*  | ≤ 2048 chars, decodes per Q-14 format |
| `pnr`       | string | ✓*  | matches PNR format (Q-43)             |

*one required; both → 400.

**Responses**

| Status | Body                                                                                               |
| ------ | -------------------------------------------------------------------------------------------------- |
| 200    | `VerificationResult` (below) — **always 200 for well-formed input**, even verdict INVALID (AC-033) |
| 400    | `VALIDATION_ERROR` (neither/both fields, malformed PNR shape)                                      |
| 401    | `TOKEN_INVALID`                                                                                    |
| 403    | `FORBIDDEN` (customer role)                                                                        |

**VerificationResult schema**

| Field        | Type                                                                   |
| ------------ | ---------------------------------------------------------------------- |
| `verdict`    | enum `VALID \| INVALID \| CANCELLED \| NOT_CONFIRMED \| TRIP_MISMATCH` |
| `pnr`        | string \| null                                                         |
| `checkedAt`  | RFC 3339                                                               |
| `trip`       | `{ trainNumber, date, origin, destination }` \| null                   |
| `passengers` | array `{ name, coachCode, seat }` \| null (staff-scoped PII — Q-02)    |
| `message`    | human-readable reason                                                  |

Trip match inputs (which fields staff must supply for MISMATCH detection, e.g., expected `date`/`trainNumber`): ⏳ Q-44 — optional `expected: { date?, trainNumber? }` in body.

### `POST /staff/verifications/{pnr}/inspect` — mark inspected (conditional, FR-037)

|           |                                                                                      |
| --------- | ------------------------------------------------------------------------------------ |
| Auth      | Bearer `staff`/`admin`                                                               |
| Status    | ⏳ **Q-20** — only implemented if anti-reuse marking is adopted                      |
| Responses | 200 `{ inspectedAt, staffId }` · 409 `ALREADY_INSPECTED` · 404 · 422 (not confirmed) |
