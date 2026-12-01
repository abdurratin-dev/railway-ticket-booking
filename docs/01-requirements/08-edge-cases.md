# SRS-8 — Edge Cases and Error Scenarios

ID prefix: **EC**. Expected behavior; ties to AC/BR where relevant. Unresolved policy parameters are flagged.

## 8.1 Concurrency & availability

| ID     | Scenario                                                            | Expected behavior                                                                                                                                         |
| ------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EC-001 | Two customers select the same last free seat at the same time       | Exactly one booking wins; loser gets "seat no longer available" and refreshes availability (BR-006, AC-008)                                               |
| EC-002 | Customer holds a seat, abandons checkout, another customer wants it | Hold expires per Q-06; seat freed automatically (BR-004, AC-009)                                                                                          |
| EC-003 | Customer's payment "succeeds" after hold already expired            | Do not confirm silently; resolve per payment rule — requires decision (Q-06/Q-04 interplay) ❓                                                            |
| EC-004 | Seat double-assigned due to admin data fix                          | Detectable via invariant check; admin tooling to resolve ❓ (Q-34)                                                                                        |
| EC-005 | Admin edits schedule while customers are booking                    | Existing bookings keep their trip data (BR-028); new search reflects change; conflicting edit (time change affecting sold trips) requires confirmation ❓ |

## 8.2 Search & schedule

| ID     | Scenario                                                      | Expected behavior                                                           |
| ------ | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| EC-006 | Origin = destination                                          | Reject with validation error (AC-004 pattern)                               |
| EC-007 | Date far in the future beyond schedule range                  | Return empty result with "no trains scheduled" message (AC-002)             |
| EC-008 | Date crosses midnight / arrives next day                      | Show "+1 day" on arrival time (display convention)                          |
| EC-009 | Train cancelled by admin after tickets sold                   | Policy needed: notify/cancel/refund ❓ (Q-36)                               |
| EC-010 | DST/timezone edge for schedules                               | Store times in a single defined timezone; display per user locale ❓ (Q-37) |
| EC-011 | Search result page with zero-length duration or bad seed data | Validation on admin input prevents; data integrity check on seed (AC-028)   |

## 8.3 Booking & passenger

| ID     | Scenario                                                    | Expected behavior                                                                         |
| ------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| EC-012 | Duplicate passenger names in one booking                    | Allowed (two people may share a name); PNR distinguishes                                  |
| EC-013 | Passenger name with unicode/emoji/long input                | Validate length & charset; accept reasonable unicode names; reject beyond limit ❓ (Q-09) |
| EC-014 | Booking with 0 seats or exceeding limit                     | Reject (BR-005, AC-010)                                                                   |
| EC-015 | Client tampers with fare/price field in request             | Ignore client price; server computes (BR-018, AC-016)                                     |
| EC-016 | Browser back button after payment confirmation              | Show existing confirmation (idempotent view), don't re-charge/re-book                     |
| EC-017 | PNR lookup for unknown PNR                                  | 404 with generic message (no enumeration leak — consider response uniformity ❓ Q-38)     |
| EC-018 | Duplicate submission of booking confirmation (double-click) | Idempotent handling: one booking, one PNR (AC-012)                                        |

## 8.4 Payment

| ID     | Scenario                                        | Expected behavior                                                                |
| ------ | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| EC-019 | Simulated cash flow abandoned mid-way           | Booking stays pending until hold expiry → auto-cancel/release (EC-002)           |
| EC-020 | Simulated payment invoked twice for one booking | Second call returns the same result; no double state change (idempotency)        |
| EC-021 | Future gateway webhook arrives twice            | Idempotent confirm (BR-017)                                                      |
| EC-022 | Gateway failure/timeout (future)                | Booking remains pending/failed; clear retry path; never half-confirmed ❓ (Q-04) |

## 8.5 Tickets & QR

| ID     | Scenario                                             | Expected behavior                                                                |
| ------ | ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| EC-023 | Screenshot of ticket used after cancellation         | Verdict "cancelled" from server lookup (AC-020)                                  |
| EC-024 | Damaged/blurry QR or manual entry of wrong PNR       | Clear "invalid" verdict, no 5xx (AC-033)                                         |
| EC-025 | QR from another trip/date                            | Trip mismatch verdict (AC-032)                                                   |
| EC-026 | Forged/altered QR payload (offline-editable content) | Server-side verification; payload must not be trivially forgeable (BR-021, Q-14) |
| EC-027 | Ticket opened without login after session loss       | Recovery via PNR + ownership check (depends on Q-03)                             |

## 8.6 Cancellation

| ID     | Scenario                                        | Expected behavior                                                        |
| ------ | ----------------------------------------------- | ------------------------------------------------------------------------ |
| EC-028 | Cancel exactly at the policy boundary time      | Define boundary as inclusive/exclusive ❓ (Q-17)                         |
| EC-029 | Two cancellation requests race (user + admin)   | Exactly one takes effect; second gets idempotent/409 response            |
| EC-030 | Cancel a booking whose payment hasn't completed | Per state machine (BR-011): allowed as "abandoned" or rejected ❓ (Q-04) |

## 8.7 Auth, roles, platform

| ID     | Scenario                                       | Expected behavior                                       |
| ------ | ---------------------------------------------- | ------------------------------------------------------- |
| EC-031 | Customer A guesses/enumerates customer B's PNR | 403/404, no data (AC-024); rate-limit lookups (NFR-012) |
| EC-032 | Expired/invalid JWT or forged token            | 401; no partial access (AGENTS.md §5)                   |
| EC-033 | Staff account deactivated mid-session          | Immediate denial on next request                        |
| EC-034 | MongoDB down at runtime                        | Structured 503; no crash loop (NFR-008, AC-036)         |
| EC-035 | Malformed JSON body / huge payload             | 400 with structured error; body-size limit ❓ (Q-39)    |
| EC-036 | Seed script run against production-like env    | Blocked by env guard ❓ (Q-35, BR-027)                  |
