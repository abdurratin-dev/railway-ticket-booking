# API-3 — Search, Stations, Trains, Schedules, Seat Availability

All read-only, public (rate-limited per API-1 §7). Data authored by admin/seed (A-02).

## `GET /stations`

|      |        |
| ---- | ------ |
| Auth | Public |

**Query:** `q` (optional, ≥2 chars, name/code substring), `limit` (default 50), `offset`.

**Responses:** 200 `{ items: Station[], meta }` · 400 `VALIDATION_ERROR`.

**Station schema**

| Field  | Type   | Notes                             |
| ------ | ------ | --------------------------------- |
| `id`   | string |                                   |
| `code` | string | unique station code (e.g., `DHA`) |
| `name` | string |                                   |
| `city` | string |                                   |

## `GET /trains`

|      |        |
| ---- | ------ |
| Auth | Public |

**Query:** `limit`, `offset`, `q` (optional number/name filter).

**Responses:** 200 `{ items: TrainSummary[], meta }` · 400.

**TrainSummary:** `{ id, number, name, trainType?, coaches: Coach[] }` where `Coach = { coachCode, class?, seatCount }` (seat-map detail ⏳ Q-12/A-05).

## `GET /trains/{trainId}`

200 `Train` (full incl. seat map) · 404 `TRAIN_NOT_FOUND` · 400 invalid ObjectId.

## `GET /trains/{trainId}/schedules`

|      |        |
| ---- | ------ |
| Auth | Public |

**Query:** `from` (ISO date, optional), `to` (ISO date, optional); default next 7 days ⏳ window pending.

**Responses:** 200 `{ items: Schedule[], meta }` · 404 · 400.

## `GET /schedules/{scheduleId}`

200 `Schedule` with ordered `stops[]` · 404 `SCHEDULE_NOT_FOUND`.

**Schedule schema**

| Field                     | Type     | Notes                                                                                   |
| ------------------------- | -------- | --------------------------------------------------------------------------------------- |
| `id`                      | string   |                                                                                         |
| `trainId`                 | string   |                                                                                         |
| `days`                    | string[] | e.g. `["MON","TUE",...]`                                                                |
| `stops`                   | array    | `{ stationCode, arrivalTime?, departureTime, dayOffset }` (dayOffset → EC-008 "+1 day") |
| `activeFrom` / `activeTo` | ISO date | validity range                                                                          |

## `GET /search` — train search (FR-001–005)

|            |               |
| ---------- | ------------- |
| Auth       | Public        |
| Rate limit | 60/min (Q-24) |

**Query params**

| Param            | Type     | Req | Validation                                           |
| ---------------- | -------- | --- | ---------------------------------------------------- |
| `origin`         | string   | ✓   | station code, must differ from destination (EC-006)  |
| `destination`    | string   | ✓   | station code                                         |
| `date`           | ISO date | ✓   | today ≤ date ≤ schedule horizon (AC-003)             |
| `sort`           | enum     | ✗   | `departure_asc\|departure_desc\|duration_asc` (Q-10) |
| `limit`/`offset` | int      | ✗   | defaults 20/0                                        |

**Responses**

| Status | Body                                                              |
| ------ | ----------------------------------------------------------------- |
| 200    | `{ items: SearchResult[], meta }`                                 |
| 400    | `VALIDATION_ERROR` (past date, empty fields, origin=destination)  |
| 404    | _not used_ — empty result returns 200 with empty `items` (AC-002) |

**SearchResult schema**

| Field                          | Type                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------- |
| `scheduleId`, `trainId`        | string                                                                          |
| `trainNumber`, `trainName`     | string                                                                          |
| `departureTime`, `arrivalTime` | `HH:MM`                                                                         |
| `dayOffset`                    | int (arrival day, EC-008)                                                       |
| `durationMinutes`              | int                                                                             |
| `stopsTouched`                 | int (intermediate count)                                                        |
| `seatsAvailable`               | int (total for route)                                                           |
| `classes`                      | array `{ class, seatsAvailable, fareFrom? }` (fare ⏳ Q-13; omit until decided) |

## `GET /seats/availability` — seat availability (FR-006/008)

|            |                |
| ---------- | -------------- |
| Auth       | Public         |
| Rate limit | same as search |

**Query:** `trainId` (✓), `date` (✓, ISO), `origin` (✓), `destination` (✓).

**Responses**

| Status | Body                                       |
| ------ | ------------------------------------------ |
| 200    | `Availability` (below)                     |
| 400    | `VALIDATION_ERROR`                         |
| 404    | `TRAIN_NOT_FOUND` / `NO_SCHEDULE_FOR_DATE` |

**Availability schema** (granularity ⏳ Q-12 — list form chosen; counts derivable)

```json
{
  "trainId": "…",
  "date": "2026-12-15",
  "origin": "DHA",
  "destination": "CTG",
  "holdExpiresInMinutes": 10,
  "coaches": [
    {
      "coachCode": "A",
      "seats": [
        { "seat": "12", "status": "available" },
        { "seat": "13", "status": "booked" },
        { "seat": "14", "status": "held" },
        { "seat": "15", "status": "out_of_service" }
      ]
    }
  ]
}
```

- `status` enum mirrors BR-003. `held` seats never expose holder identity (PII).
- Availability is advisory: **the booking call re-checks atomically** (BR-006, AC-008).
