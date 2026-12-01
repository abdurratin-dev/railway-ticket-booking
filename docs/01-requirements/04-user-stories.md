# SRS-4 — User Stories

Format: **As a** <role>, **I want** <goal>, **so that** <benefit>. Priority: M = MVP, F = future, C = conditional (see open questions in SRS-9).

## 4.1 Customer

| ID     | Story                                                                                                                       | Priority | FRs                    |
| ------ | --------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------- |
| US-001 | As a customer, I want to search trains by route and date, so that I can find options for my journey.                        | M        | FR-001, FR-005         |
| US-002 | As a customer, I want to see departure/arrival times and duration in results, so that I can compare trains quickly.         | M        | FR-001                 |
| US-003 | As a customer, I want to view a train's full schedule with stops, so that I know exactly where it goes.                     | M        | FR-002                 |
| US-004 | As a customer, I want to see which seats are free, so that I can choose where to sit.                                       | M        | FR-006, FR-008         |
| US-005 | As a customer, I want my selected seats held while I complete the booking, so that nobody takes them.                       | M        | FR-009, FR-010         |
| US-006 | As a customer, I want to enter passenger names for each seat, so that the ticket is issued correctly.                       | M        | FR-011, FR-012         |
| US-007 | As a customer, I want to see the total fare before paying, so that I know what I'm committing to.                           | M        | FR-016                 |
| US-008 | As a customer, I want to pay with a simulated cash option in the demo, so that I can complete a booking without real money. | M        | FR-015                 |
| US-009 | As a customer, I want to receive an e-ticket with a PNR and QR code, so that I have proof of booking.                       | M        | FR-014, FR-019, FR-020 |
| US-010 | As a customer, I want to view and print my e-ticket later from my bookings, so that I don't lose it.                        | M        | FR-021, (FR-027 C)     |
| US-011 | As a customer, I want to cancel my booking, so that I can change my plans.                                                  | M        | FR-023, FR-025         |
| US-012 | As a customer, I want to know the cancellation/refund outcome before confirming, so that there are no surprises.            | M        | FR-024, BR-009 (Q-17)  |
| US-013 | As a customer, I want a mobile-friendly flow, so that I can book from my phone.                                             | M        | NFR-015                |
| US-014 | As a customer, I want to book without creating an account _or_ with one — (pending Q-03).                                   | C        | FR-027, FR-028         |
| US-015 | As a customer, I want to pay online with a card/UPI in the future, so that payment is realistic.                            | F        | FR-017, FR-018 (Q-05)  |
| US-016 | As a customer, I want to receive my ticket by email/SMS, so that I don't need to screenshot it.                             | F        | Q-08                   |

## 4.2 Admin

| ID     | Story                                                                                                    | Priority | FRs           |
| ------ | -------------------------------------------------------------------------------------------------------- | -------- | ------------- |
| US-020 | As an admin, I want to add/edit/remove trains and their seat maps, so that the catalog stays current.    | M        | FR-029        |
| US-021 | As an admin, I want to define schedules (days, stops, times), so that search returns valid trips.        | M        | FR-030        |
| US-022 | As an admin, I want to find any booking by PNR or passenger, so that I can support customers.            | M        | FR-031        |
| US-023 | As an admin, I want to cancel a booking on a customer's behalf, so that support requests can be handled. | M        | FR-031        |
| US-024 | As an admin, I want to manage user accounts and roles, so that access is controlled.                     | M        | FR-032 (Q-02) |
| US-025 | As an admin, I want to seed/reset demo data, so that demos start from a known state.                     | M        | FR-034        |
| US-026 | As an admin, I want dashboards for bookings/cancellations/occupancy, so that I can spot trends.          | F        | FR-033 (Q-19) |

## 4.3 Ticket Checker / Staff

| ID     | Story                                                                                                                      | Priority | FRs            |
| ------ | -------------------------------------------------------------------------------------------------------------------------- | -------- | -------------- |
| US-030 | As staff, I want to scan or type a QR/PNR to validate a ticket, so that I can check passengers quickly.                    | M        | FR-035         |
| US-031 | As staff, I want a clear valid/invalid/cancelled verdict with trip details, so that I can decide confidently.              | M        | FR-035, FR-036 |
| US-032 | As staff, I want validation to work even when the ticket is for today's trip with weak connectivity (stretch — undecided). | C        | Q-30           |
| US-033 | As staff, I want to mark a ticket inspected so the same ticket isn't reused on one trip.                                   | C        | FR-037 (Q-20)  |

## 4.4 System / Cross-cutting

| ID     | Story                                                                                           | Priority |
| ------ | ----------------------------------------------------------------------------------------------- | -------- |
| US-040 | As the system, I shall release expired holds automatically so seats don't stay blocked.         | M        |
| US-041 | As the system, I shall reject concurrent double-bookings of the same seat (exactly one winner). | M        |
