# SRS-6 — Business Rules

Each rule: **ID — statement — status**. Rules marked ❓ are placeholders whose parameters must not be guessed; they are tracked in SRS-9.

## 6.1 Inventory & availability

| ID     | Rule                                                                                                                                            | Status                     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| BR-001 | A seat is uniquely identified per trip as (train, date, coach, seat number). Two trips never share a seat inventory.                            | Confirmed (implied)        |
| BR-002 | Only trips whose schedule exists for the requested date are returned in search.                                                                 | Confirmed                  |
| BR-003 | A seat can be in exactly one state: available, held, booked, or out-of-service (out-of-service mechanism ❓ Q-31).                              | Confirmed (mechanism open) |
| BR-004 | Holds expire after a fixed duration; expired holds return seats to available automatically. **Duration value ❓ Q-06.**                         | Open                       |
| BR-005 | A booking may cover at most N seats. **N ❓ Q-07.**                                                                                             | Open                       |
| BR-006 | For a given seat and trip, at most one active (held+paid/confirmed) reservation exists at a time; concurrent attempts yield exactly one winner. | Confirmed                  |

## 6.2 Pricing

| ID     | Rule                                                                                                                                                                                                       | Status    |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| BR-007 | Fares derive from configuration (e.g., base fare per class × distance/route, plus any adjustments), never from hardcoded literals in UI. **Exact formula, currency, and class definitions ❓ Q-13, Q-32.** | Open      |
| BR-008 | The fare displayed at payment equals the fare stored on the booking at confirmation (no post-confirmation repricing except admin correction).                                                              | Confirmed |
| BR-009 | Cancellation may produce a refund amount per policy. **Policy: allowed window, fee/%, refund to what instrument ❓ Q-17.**                                                                                 | Open      |

## 6.3 Booking lifecycle

| ID     | Rule                                                                                                                                            | Status                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| BR-010 | Booking states follow a defined machine (draft/pending → confirmed → cancelled; plus paid/failed payment sub-states). **Exact states ❓ Q-04.** | Open (structure confirmed)           |
| BR-011 | Only valid transitions are permitted; illegal transitions are rejected (409/422), never silently applied.                                       | Confirmed                            |
| BR-012 | A booking is only "confirmed" after payment is recorded (simulated cash counts as paid in demo).                                                | Confirmed                            |
| BR-013 | Cancellation releases all seats of the booking atomically with the status change.                                                               | Confirmed                            |
| BR-014 | A cancelled booking cannot be un-cancelled in MVP (admin rebooking = new booking).                                                              | Confirmed (assumption — verify Q-33) |
| BR-015 | Each booking has exactly one PNR, unique across the system, immutable after creation.                                                           | Confirmed                            |

## 6.4 Payment

| ID     | Rule                                                                                                                  | Status             |
| ------ | --------------------------------------------------------------------------------------------------------------------- | ------------------ |
| BR-016 | Simulated cash payment never touches a real payment provider; it transitions the order to paid and is labeled "demo". | Confirmed          |
| BR-017 | Online payment (future) must be idempotent: repeated callbacks confirm at most once.                                  | Confirmed (future) |
| BR-018 | Payment amounts are server-computed; the client cannot set the price.                                                 | Confirmed          |

## 6.5 Ticketing & validation

| ID     | Rule                                                                                                                                                | Status    |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| BR-019 | Only a confirmed booking yields a valid ticket; cancelled/pending yield invalid verdicts.                                                           | Confirmed |
| BR-020 | A ticket is valid only for its booked trip (train, date, origin→destination).                                                                       | Confirmed |
| BR-021 | QR payload must contain or reference data verifiable server-side; sensitive data must not be exposed in plaintext payload (payload design ❓ Q-14). | Open      |
| BR-022 | Re-scanning a valid ticket repeatedly returns "valid" unless inspection marking is enabled (see ❓ Q-20).                                           | Open      |

## 6.6 Roles & authorization

| ID     | Rule                                                                                             | Status    |
| ------ | ------------------------------------------------------------------------------------------------ | --------- |
| BR-023 | Customers may only read/modify their own bookings.                                               | Confirmed |
| BR-024 | Admin capabilities are restricted to admin accounts; staff validation restricted to staff/admin. | Confirmed |
| BR-025 | Role hierarchy/permissions (can staff see passenger manifests? can admin refund?) **❓ Q-02.**   | Open      |

## 6.7 Admin & demo data

| ID     | Rule                                                                                                                           | Status    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ | --------- |
| BR-026 | Deleting a train with future bookings is restricted (block or soft-disable). **Behavior ❓ Q-34.**                             | Open      |
| BR-027 | Seed data is synthetic and resettable; resetting must not run against a non-demo environment accidentally (env guard ❓ Q-35). | Open      |
| BR-028 | Admin price/schedule changes apply prospectively; they do not alter already-confirmed bookings (consistent with BR-008).       | Confirmed |
