# ParcelPro — Parcel Lifecycle Workflow

Status: **PROPOSAL — awaiting approval.**
Implements brief §8 (parcel journey), §7 (business rules), and the operator actions in §6.3. State machine lives in **one place**: `api/src/modules/parcels/parcel-state.ts` (transition table + guard functions) called by the parcel actions service — controllers never decide transitions.

## 1. State machine

```mermaid
stateDiagram-v2
    [*] --> booked : customer books (prepaid: payment pending)
    booked --> cancelled : customer / admin
    booked --> received_at_origin : operator@origin\n(prepaid: requires isPaid)
    received_at_origin --> cancelled : admin
    received_at_origin --> in_transit : operator@origin\n(cross-branch)
    received_at_origin --> out_for_delivery : operator@origin\n(same-branch shortcut, brief §8)
    in_transit --> received_at_destination : operator@destination
    in_transit --> cancelled : admin
    received_at_destination --> out_for_delivery : operator@destination
    received_at_destination --> cancelled : admin
    out_for_delivery --> delivered : operator@destination\n(COD: cash ≥ due)
    out_for_delivery --> failed : operator@destination\n(reason required)
    failed --> out_for_delivery : operator@destination (retry)
    failed --> cancelled : admin
    delivered --> [*] : terminal
    cancelled --> [*] : terminal
```

Status enum (spec + **DEVIATION**): `booked, received_at_origin, in_transit, received_at_destination*, out_for_delivery, delivered, failed, cancelled` — `received_at_destination` is the approved-pending addition (database-schema §4.3).

## 2. Transition table (authoritative)

| #   | From → To                                                                                | Actor                                       | Checks before allowing                                                                                                             | Side effects                                                                                                              |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| T1  | `booked` → `received_at_origin`                                                          | Operator of **origin** branch               | parcel not terminal; if `prepaid` → `isPaid` must be true (open question #2); both branches active at booking                      | history row (branch=origin, actor)                                                                                        |
| T2  | `received_at_origin` → `in_transit`                                                      | Operator of **origin**                      | origin ≠ destination                                                                                                               | history row                                                                                                               |
| T3  | `received_at_origin` → `out_for_delivery`                                                | Operator of **origin** (same-branch parcel) | origin = destination                                                                                                               | history row                                                                                                               |
| T4  | `in_transit` → `received_at_destination`                                                 | Operator of **destination**                 | —                                                                                                                                  | history row                                                                                                               |
| T5  | `received_at_destination` → `out_for_delivery`                                           | Operator of **destination**                 | —                                                                                                                                  | history row                                                                                                               |
| T6  | `out_for_delivery` → `delivered`                                                         | Operator of **destination**                 | if `cod` → provided `collectedCash ≥ totalCodAmount` (brief §7.2); if `prepaid` → `isPaid` true                                    | history row; COD: create `payments` doc (`paymentMethod: cod`, `collectedCash`, status success); set `isPaid` for prepaid |
| T7  | `out_for_delivery` → `failed`                                                            | Operator of **destination**                 | `failureReason` ∈ fixed list (recipient unavailable, wrong address, recipient refused, phone unreachable, other) — required (§7.6) | history row with reason in notes                                                                                          |
| T8  | `failed` → `out_for_delivery`                                                            | Operator of **destination**                 | parcel still physically at destination branch                                                                                      | history row ("retry attempt")                                                                                             |
| T9  | `booked` → `cancelled`                                                                   | **Customer** (owner) or **Admin**           | status is exactly `booked` — customer cancels only before branch receipt (§7.3)                                                    | history row; if online payment succeeded → payment status handling per api-planning §4.5 (refund = manual, out of scope)  |
| T10 | `received_at_origin` / `in_transit` / `received_at_destination` / `failed` → `cancelled` | **Admin only**                              | not `out_for_delivery`/`delivered` (open question #3)                                                                              | history row                                                                                                               |

**Terminal:** `delivered` and `cancelled` accept no further transitions — service returns 409 (brief §7.3 "never be changed again").

Every transition = **one atomic conditional update** (`findOneAndUpdate({_id, status: fromStatus})`, 409 on miss) + **one history insert** in the same service call (brief §8: every movement recorded with date, time, place, who; never edited).

## 3. Role of each status in the branch dashboards (brief §6.3)

| Operator dashboard view | Query (branch-scoped)                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| Received here           | status `received_at_origin`, origin = my branch                                            |
| Ready to send           | `received_at_origin` (origin = mine) or `received_at_destination` (mine)                   |
| Arriving                | status `in_transit`, destination = mine                                                    |
| At the branch now       | origin/destination = mine ∧ status ∈ {received_at_origin, received_at_destination, failed} |
| Booked here             | origin = mine, any non-terminal status                                                     |
| Destined here           | destination = mine, any non-terminal status                                                |
| Out for delivery        | `out_for_delivery`, destination = mine                                                     |
| Delivered / Failed      | terminal/failed counts, destination = mine                                                 |
| COD collected           | sum of COD `payments.collectedCash` for my branch today                                    |

Admin dashboard (brief §6.4) = global versions of the same queries + revenue sums (see api-planning §6).

## 4. Invariants (service-enforced)

1. **Append-only history** — Mongoose pre-hooks throw on any update/delete of `parcel_histories` (database-schema §6).
2. **No self-cancellation after receipt by customer** — customer cancel only at `booked` (T9).
3. **COD delivery gate** — T6 rejects `collectedCash < totalCodAmount`; the amount actually collected is stored (brief §7.2, scenario 2).
4. **Prepaid never double-charged** — `isPaid` flips only on gateway-confirmed payment; T1 blocks unpaid prepaid hand-over (pending client answer, arch #2).
5. **Branch scope on every action** — operator's `branchId` must equal origin (T1–T3) or destination (T4–T8) of that parcel; mismatch → 403/404 (scenario 4).
6. **Active branches only** — booking validates both branches `isActive` at creation (§7.5); deactivating a branch does not strand in-flight parcels (they complete their current journey; no new bookings/assignments).
7. **Idempotent actions** — repeating an action after a concurrent click hits the conditional update and returns 409 "already moved", not a duplicate history row (brief §10).

## 5. Same-branch parcels (brief §8)

Origin = destination: skip `in_transit` entirely — `booked → received_at_origin → out_for_delivery → delivered/failed`. History records every step at the single branch.

## 6. Customer-facing journey mapping

| Brief §8 step                         | State after               | Visible in public tracking as                                                                        |
| ------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1. Booked online, Tracking ID issued  | `booked`                  | "Booked" + booking date, ETA                                                                         |
| 2–3. Handed over and received/scanned | `received_at_origin`      | "Received at origin branch"                                                                          |
| 4. Sent to destination                | `in_transit`              | "In transit"                                                                                         |
| 5. Received at destination            | `received_at_destination` | "Arrived at destination"                                                                             |
| 6. Out for delivery                   | `out_for_delivery`        | "Out for delivery"                                                                                   |
| 7a. Delivered (COD cash recorded)     | `delivered`               | "Delivered" + date (no amounts)                                                                      |
| 7b. Attempt failed (reason)           | `failed`                  | "Delivery attempt failed" (generic wording publicly; exact reason kept internal — see open question) |
| 8. Customer cancels before step 3     | `cancelled`               | "Cancelled"                                                                                          |

Public rendering strips actor identity and payment details per brief §7.7 (authentication.md §8).
