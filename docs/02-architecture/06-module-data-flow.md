# ARC-6 — Module Data Flow

End-to-end flows per use case: which modules participate, what data moves, where state changes. Sequence diagrams for booking/payment are in ARC-4; this file focuses on **module-to-module and data-store flow**.

## 6.1 Data ownership (single source of truth)

| Data                                 | Owning module  | Readers                                 |
| ------------------------------------ | -------------- | --------------------------------------- |
| Users, roles                         | `users`/`auth` | admin, auth                             |
| Trains, seat maps                    | `trains`       | search, seats, admin                    |
| Schedules (runs/stops)               | `schedules`    | search, tickets, admin                  |
| Seat availability / holds            | `seats`        | search (read), bookings (via seats API) |
| Bookings + passengers + PNR          | `bookings`     | tickets, cancellations, admin           |
| Payments                             | `payments`     | bookings (state updates), admin         |
| QR validation verdicts / inspections | `tickets`      | staff UI                                |
| Refunds (post-MVP)                   | `payments`     | cancellations, admin                    |

**Rule:** modules never write another module's collections directly — they call the owning module's service (or, at minimum, share one repository only inside the same bounded context). This keeps extraction possible later (ARC-8).

## 6.2 Search flow (FR-001–005)

```mermaid
flowchart LR
    UI[Search form] -->|origin, dest, date| API["search service"]
    API --> SCH["schedules service<br/>expand runs for date"]
    SCH --> TRN[trains service]
    TRN --> SEATS["seats service<br/>availability counts"]
    SEATS --> API -->|results DTO<br/>(shared contracts)| UI
```

- Read-only composition; no writes.
- Response built once at the backend; frontend renders as-is (B-4).
- ⏳ Index support: `(origin, destination, date)` on schedules expansion — see ARC-8.

## 6.3 Booking creation flow

```mermaid
flowchart LR
    UI[Passenger form] --> API[bookings service]
    API --> F[fare calculator<br/>config from trains/schedules]
    API --> SEATS["seats service: atomic hold<br/>(D9/Q-22)"]
    SEATS -->|hold ok| DB[(bookings + seatInventory)]
    SEATS -->|409| UI
    DB -->|pnr, expiresAt| API --> UI
```

Data written: `bookings` doc (state=pending, PNR, fare snapshot, passengers, hold ref) + seat inventory mutation — performed with atomicity per ARC-4 §4.3.

## 6.4 Payment confirmation flow (both methods)

```mermaid
flowchart LR
    subgraph Payments module
        I[initiate / IPN handler] --> AD{PaymentGateway adapter}
        AD -->|simulated cash| S[mark paid demo]
        AD -->|SSLCOMMERZ| V[validation API call]
        V -->|VALID + amount ok| S
    end
    S --> BK["bookings service:<br/>confirm(pnr) state-guarded"]
    BK --> TK["tickets service:<br/>ticket + QR payload ready"]
    TK --> UI[redirect: e-ticket page]
```

- `payments` never flips booking state itself — it calls `bookings.confirm()` (B-4, ARC-2).
- Confirmation is idempotent: second call returns current state, no error (EC-020).

## 6.5 Cancellation flow

```mermaid
flowchart LR
    UI[Cancel request] --> CN[cancellations service]
    CN --> POL{policy engine Q-17}
    POL -->|allowed| BK["bookings: cancel (state-guarded)"]
    BK --> SEATS["seats: release hold/booked"]
    BK --> PAY["payments: refund entry<br/>(demo record or SSLCOMMERZ refund Q-41)"]
    BK --> UI[cancelled + refund summary]
    POL -->|blocked| UI[409 policy message]
```

Booking + seat release + refund record happen in **one logical transaction** (ARC-4 §4.1) — partial failure must not leave seats orphaned.

## 6.6 Staff validation flow (FR-035/036)

```mermaid
flowchart LR
    UI[QR scan / PNR entry] --> API["tickets service: validate()"]
    API --> Q{payload parse + verify Q-14}
    Q -->|malformed| V[INVALID - no 5xx AC-033]
    Q -->|pnr/token| BK[(bookings lookup)]
    BK --> R{verdict}
    R -->|confirmed + trip match| V2[VALID + trip/passenger details]
    R -->|cancelled/pending| V3[CANCELLED/NOT VALID]
    R -->|wrong date/train| V4[TRIP MISMATCH]
    R -->|unknown| V[INVALID]
    V2 & V3 & V4 & V --> UI
```

- Validation is **read-mostly**: writes only if inspection marking enabled (Q-20 → `ticketInspections` collection).

## 6.7 Admin management flow

- Admin CRUD goes through the same module services as the public flows (no separate "admin logic"), wrapped by RBAC middleware + audit logging.
- Seed/reset (FR-034): separate script in `admin` module, **env-guarded** so it cannot run outside demo (Q-35/BR-027).

## 6.8 Background flows (in-process workers)

| Job                      | Trigger                 | Action                                                                             | Pending                           |
| ------------------------ | ----------------------- | ---------------------------------------------------------------------------------- | --------------------------------- |
| Hold expiry sweep        | interval (e.g., 30–60s) | `pending` bookings past `expiresAt` → `expired`; release seats                     | Q-06 (duration), Q-23 (mechanism) |
| Payment reconciliation   | interval                | Compare `confirming` payments with gateway status (validation API) for missed IPNs | Q-04 states, Q-41                 |
| (Future) ticket delivery | on confirm              | email/SMS send                                                                     | Q-08                              |

Workers share the service layer (not raw DB writes) and are safe to run once per API replica **only after** job leader-election/interval decision — currently acceptable as idempotent sweeps (ARC-8 risk R-6).
