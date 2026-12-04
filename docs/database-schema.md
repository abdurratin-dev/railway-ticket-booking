# ParcelPro — Database Schema Design

Status: **PROPOSAL — awaiting approval.**
Source spec: `collection.json` (developer's design; recover with `git show HEAD:collection.json`). Deviations from that spec are marked **[DEVIATION]** and need sign-off. Mongoose models live in `api/src/modules/<name>/*.model.ts`; Better Auth manages its own four collections (§5).

## 1. Entity relationships

```mermaid
erDiagram
    users ||--o{ parcels : "books (customerId)"
    branches ||--o{ parcels : "origin (originBranchId)"
    branches ||--o{ parcels : "destination (destinationBranchId)"
    branches ||--o{ users : "employs operators (branchId)"
    parcels ||--o{ parcel_histories : "immutable log"
    parcels ||--o{ payments : "payment attempts / COD record"
    users ||--o{ parcel_histories : "acts (actorId)"
    pricing_rules }o--|| branches : "matched via division fields"
```

Cardinalities: a parcel has exactly 1 customer, 1 origin branch, 1 destination branch (possibly equal), ≥1 history rows, 0..n payment attempts (≤1 online success, ≤1 COD success). An operator user has exactly 0 or 1 branch (`branchId` null for customer/admin).

## 2. Collections (from spec, with annotations)

### users — auth + domain identity (merged, see §4.1)

| Field                 | Type                                                          | Notes                                 |
| --------------------- | ------------------------------------------------------------- | ------------------------------------- |
| name                  | String, required                                              |                                       |
| email                 | String, **unique index**                                      | Better Auth requires uniqueness       |
| phone                 | String, **unique sparse index**                               | required per spec — see deviation 4.5 |
| role                  | enum `customer｜operator｜admin`, indexed                     |                                       |
| branchId              | ObjectId → branches, nullable                                 | required exactly when role = operator |
| profilePicture        | String (URL/path), nullable                                   | storage decision open (arch #8)       |
| status                | enum `active｜suspended｜inactive`, default `active`, indexed | drives immediate lockout              |
| emailVerified         | Boolean                                                       | Better Auth field                     |
| createdAt / updatedAt | DateTime                                                      | timestamps                            |

No `passwordHash` here — see §4.1.

### branches (exists as a model today)

`code` (unique index, e.g. `DHK-01`), `name`, `division`, `district`, `address`, `isActive` (default `true`, indexed), timestamps. Unique `code` enforces brief §7.5.

### parcels

| Field                                                  | Notes                                                                                                      |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| trackingId                                             | unique index; format `PRCL-<year>-<6 base36 chars>`; generated in `lib/tracking-id.ts`, retry on collision |
| customerId                                             | ref users, indexed                                                                                         |
| originBranchId / destinationBranchId                   | ref branches, indexed                                                                                      |
| sender {name, phone} / receiver {name, phone, address} | plain values (snapshot — branch staff may edit later; no refs)                                             |
| weightKg, description                                  |                                                                                                            |
| paymentType                                            | enum `prepaid｜cod`                                                                                        |
| deliveryCharge                                         | price **snapshot** taken at booking by `lib/pricing.ts` (rules may change later — brief §13)               |
| codProductAmount                                       | default 0                                                                                                  |
| totalCodAmount                                         | `deliveryCharge + codProductAmount`; **due only when paymentType = cod**                                   |
| status                                                 | enum see §4.3, indexed                                                                                     |
| failureReason                                          | required iff status = `failed` (service-enforced)                                                          |
| isPaid                                                 | default false; set true only by confirmed prepaid payment                                                  |
| estimatedDeliveryAt                                    | **[DEVIATION 4.4]** nullable — needed by public tracking (brief §7.7), pending SLA decision                |
| timestamps                                             |                                                                                                            |

### parcel_histories — append-only audit (brief §8: never edited or deleted)

`parcelId` (indexed), `trackingId` (indexed), `status` (status _after_ the action), `branchId`, `actorId`, `actorRole`, `notes` (default `''`), `timestamp` (indexed). Compound index `{ parcelId, timestamp }` for timeline reads. **Enforced immutability:** Mongoose `pre('updateOne'/'updateMany'/'findOneAndUpdate'/'deleteOne'/'deleteMany')` hooks on this model throw.

### payments — online gateway attempts + COD cash record

`parcelId` (indexed), `trackingId` (indexed), `customerId` (indexed), `amount`, `paymentMethod` enum `online_gateway｜cod`, `gatewayName` (e.g. `SSLCommerz`), `gatewayTransactionId` (unique sparse index = val_id), `status` enum `pending｜success｜failed｜refunded` (indexed; `refunded` reserved, unused in Phase 1), `collectedCash` (COD: actual cash taken), timestamps.

Integrity indexes (proposed, service-level checks remain primary):

- partial unique `{ parcelId: 1 }` where `{ status: 'success', paymentMethod: 'online_gateway' }` → a parcel can never be paid twice online (brief §9);
- partial unique `{ parcelId: 1 }` where `{ status: 'success', paymentMethod: 'cod' }` → one COD record per parcel.

One document per attempt: failed/pending attempts are kept for audit; the successful attempt is the parcel's payment of record.

### pricing_rules — dynamic charges (brief §13: easy to update)

`ruleName`, `condition { originDivision?, destinationDivision? }` (null = wildcard), `baseWeightKg` (default 1), `baseCharge`, `extraKgCharge`, `isActive` (default true), timestamps.

**Seeded from brief §7.1:** rule A `{origin: 'Dhaka', destination: 'Dhaka', base: 60, extraKg: 20}`; rule B `{null, null, base: 120, extraKg: 20}` (fallback).
**Matching:** active rules whose condition matches the quote's divisions; most-specific wins (both divisions set > one set > wildcard).
**Formula:** `units = ceil(weightKg)` (partial kg charged full — brief §7.1); `extraUnits = max(0, units − baseWeightKg)`; `charge = baseCharge + extraUnits × extraKgCharge`. Example from brief: 2.5 kg outside Dhaka → `120 + 2×20 = 160` ✓.

## 3. Index summary

| Collection       | Index                                                                                                | Purpose                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| users            | email unique; phone unique sparse; role; status                                                      | auth, lookups, admin filters                   |
| branches         | code unique; division; district                                                                      | uniqueness (§7.5), search                      |
| parcels          | trackingId unique; customerId; origin/destination branch; status                                     | tracking + branch-scoped lists + admin filters |
| parcel_histories | {parcelId, timestamp}; trackingId; timestamp                                                         | timeline reads                                 |
| payments         | gatewayTransactionId unique sparse; parcelId; trackingId; customerId; status; 2 partial uniques (§2) | idempotency, "no double charge"                |
| pricing_rules    | isActive                                                                                             | quote engine                                   |

## 4. Deviations from `collection.json` — approval required

1. **users merged with Better Auth's `user` model [DEVIATION]** — Better Auth owns `user / session / account / verification` collections. Proposal: point Better Auth's user model at the `users` collection above and add `role`, `branchId`, `status`, `phone`, `profilePicture` as additional fields, so there is exactly one identity store (no linking two tables). Alternative rejected: separate auth table + domain table (join on every request, drift risk).
2. **`users.passwordHash` dropped [DEVIATION]** — Better Auth stores the password hash in `account` (provider `credential`). Keeping both would create two sources of truth for credentials.
3. **`received_at_destination` added to parcel status enum [DEVIATION]** — required by brief §8 step 5 and the operator action "receive incoming" (see arch #4). Without it, arrival and dispatch are indistinguishable in the dashboard ("arriving" vs "ready to send").
4. **`estimatedDeliveryAt` added to parcels [DEVIATION]** — public tracking must show an estimated delivery date (§7.7); value computed at booking from origin/destination zone, pending SLA decision (arch #1).
5. **`phone` becomes sparse-unique, required-at-profile [DEVIATION]** — Google sign-up has no phone (arch #5). Rule: phone required before a customer can book; index sparse so unverified Google rows don't block.
6. **`failureReason` "required only if failed"** — enforced in the service (conditional requirement is not expressible cleanly in Mongoose `required`); no schema change.

No other fields are added. Everything else in `collection.json` is adopted as written.

## 5. Better Auth collections (managed, do not hand-model)

`user` (mapped to `users` per §4.1), `session`, `account` (credentials + OAuth tokens), `verification` (password-reset tokens). Exact configuration keys must be verified against the installed Better Auth version at implementation time (nothing installed yet). These collections are accessed only through Better Auth APIs — never via our Mongoose models.

## 6. Integrity rules enforced outside the schema

- **Terminal states** (`delivered`, `cancelled`) are immutable — the services refuse any further transition (brief §7.3).
- **Transitions use conditional updates** (`findOneAndUpdate({ _id, status: expected })`) so concurrent operator clicks can't double-advance a parcel (brief §10 "no duplicate … even if several people use the system").
- **History rows are written in the same service call** as every status change — a status change without a history row is a bug; public tracking renders this log with actor identity stripped (brief §7.7).
- **Tracking ID generation** retries on duplicate-key error (max 5) — uniqueness is guaranteed by the index, not by randomness alone.
