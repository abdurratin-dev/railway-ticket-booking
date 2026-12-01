# SRS-2 — Functional Requirements

Priority: **M** = MVP, **F** = Future (post-MVP), **C** = conditional / depends on unresolved question.
Each requirement maps to acceptance criteria in SRS-5 and rules in SRS-6.

## 2.1 Train Search & Schedules (Customer)

| ID     | Requirement                                                                                                                                             | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-001 | The system shall let a user search trains by origin, destination, and travel date, returning matching trains with departure/arrival times and duration. | M        |
| FR-002 | The system shall display a train's full schedule (stops, times) for a selected date.                                                                    | M        |
| FR-003 | The system shall allow filtering/sorting of results (e.g., departure time, duration) — filter set to be confirmed (Q-10).                               | M        |
| FR-004 | The system shall show clearly when no trains match, with a suggestion to change the date/route.                                                         | M        |
| FR-005 | Search inputs (origin, destination, date) shall be validated before querying; past dates are rejected with a message.                                   | M        |

## 2.2 Seat Availability & Selection

| ID     | Requirement                                                                                                                          | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-006 | The system shall show seat availability for a selected train/date/route (available / occupied / held — granularity undecided, Q-12). | M        |
| FR-007 | The system shall let the customer select one or more seats up to a per-booking limit (limit value undecided, Q-07).                  | M        |
| FR-008 | The system shall prevent selection of seats already booked or held for the same trip.                                                | M        |
| FR-009 | The system shall temporarily hold selected seats while the booking is completed (mechanism/duration undecided — Q-06, BR-006).       | M        |
| FR-010 | Held seats shall expire automatically if the booking is not completed in time, returning them to availability.                       | M        |

## 2.3 Passenger Information & Booking

| ID     | Requirement                                                                                                                                                        | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-011 | The system shall collect passenger details per seat: at minimum full name; additional fields (age, gender, ID proof, contact) undecided (Q-09).                    | M        |
| FR-012 | The system shall validate passenger entries (required fields, format) before creating a booking.                                                                   | M        |
| FR-013 | The system shall create a booking in a defined state machine: `pending → confirmed → (cancelled)` (+ payment states — Q-04). State diagram to be finalized (Q-04). | M        |
| FR-014 | The system shall generate a unique PNR per booking and expose booking lookup by PNR (and by account where applicable).                                             | M        |

## 2.4 Payment (simulated cash MVP; online future)

| ID     | Requirement                                                                                                                                                  | Priority       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| FR-015 | The system shall offer a **simulated cash payment** option that marks the booking as paid without transferring money, clearly labeled as demo in the UI.     | M              |
| FR-016 | The system shall compute the total fare from configurable inputs before payment (fare formula undecided — Q-13; must not be hardcoded arbitrarily).          | M              |
| FR-017 | The system shall define an online-payment interface/extension point so a gateway can be added without reworking booking flow; no gateway implemented in MVP. | M              |
| FR-018 | Payment callbacks/webhooks (if any) shall be idempotent and never double-confirm a booking.                                                                  | F (until Q-05) |

## 2.5 e-ticket & QR Code

| ID     | Requirement                                                                                                                                                                          | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-019 | Upon confirmation, the system shall generate an e-ticket showing PNR, train, origin/destination, date/time, coach/seat, passenger name(s), and fare.                                 | M        |
| FR-020 | The system shall render a QR code on the ticket encoding data sufficient for staff validation (QR payload format undecided — Q-14).                                                  | M        |
| FR-021 | The system shall allow the customer to view and re-download/print their e-ticket from their bookings list.                                                                           | M        |
| FR-022 | QR codes shall be generated client-side or server-side with a library (choice undecided — Q-15); tickets must remain scannable after booking state changes are reflected via lookup. | M        |

## 02.6 Cancellation

| ID     | Requirement                                                                                                                      | Priority |
| ------ | -------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-023 | The system shall let the customer cancel a confirmed booking (whole-booking only in MVP; partial cancellation undecided — Q-16). | M        |
| FR-024 | Cancellation shall be blocked or allowed per rules (time window, refund eligibility — policy undecided, Q-17 / BR-009).          | M        |
| FR-025 | Cancelled bookings shall release seats back to availability immediately.                                                         | M        |
| FR-026 | The system shall record cancellation timestamp and reason (cancellation reason list undecided — Q-18).                           | M        |

## 2.7 Customer Account (scope conditional)

| ID     | Requirement                                                                                                    | Priority |
| ------ | -------------------------------------------------------------------------------------------------------------- | -------- |
| FR-027 | Customers shall be able to register/log in and see their bookings.                                             | C (Q-03) |
| FR-028 | Booking without an account (guest booking + PNR lookup) may be supported instead of / in addition to accounts. | C (Q-03) |

## 2.8 Admin Management

| ID     | Requirement                                                                                                               | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-029 | Admin shall create, read, update, delete trains (number, name, route info, coaches/seat map definition).                  | M        |
| FR-030 | Admin shall manage schedules (train runs: days, stops, times) for date ranges.                                            | M        |
| FR-031 | Admin shall view, search, and cancel any booking; reissue status changes per state machine (FR-013).                      | M        |
| FR-032 | Admin shall manage user accounts and roles (subject to Q-02 role model).                                                  | M        |
| FR-033 | Admin shall view basic operational metrics (bookings per day, cancellations, occupancy) — exact metrics undecided (Q-19). | F        |
| FR-034 | Admin shall be able to seed/reset demo data (trains, schedules, bookings) for the demo environment.                       | M        |

## 2.9 Ticket Checker / Staff

| ID     | Requirement                                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| FR-035 | Staff shall validate a ticket by scanning/entering QR content or PNR, receiving: valid / invalid / cancelled / already-used status. | M   |
| FR-036 | Validation shall work for the correct trip (date, train, route) and flag mismatched trips (e.g., wrong date).                       | M   |
| FR-037 | Staff shall be able to mark a ticket as inspected to prevent re-use within a trip (inspection policy undecided — Q-20).             | C   |

## 2.10 Cross-cutting

| ID     | Requirement                                                                                                                       | Priority |
| ------ | --------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-038 | All mutations shall be authorized: customers only access their own bookings; staff/admin have scoped permissions (matrix — Q-02). | M        |
| FR-039 | All input shall be schema-validated server-side (AGENTS.md §5); invalid input → 400 with structured error.                        | M        |
| FR-040 | The system shall expose a consistent JSON error envelope on all endpoints (AGENTS.md §6).                                         | M        |
