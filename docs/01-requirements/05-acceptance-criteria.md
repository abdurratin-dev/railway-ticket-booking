# SRS-5 — Acceptance Criteria

Given / When / Then format. Each AC references FRs from SRS-2. Testable; automated where practical (AGENTS.md §7).

## 5.1 Search (FR-001–FR-005)

- **AC-001** — Given a valid origin, destination, and future date, When I submit search, Then I see a list of trains with departure time, arrival time, and duration.
- **AC-002** — Given a route with no trains on the chosen date, When I search, Then I see a friendly "no results" message and can change the date/route.
- **AC-003** — Given a past date, When I submit search, Then the input is rejected with a clear validation error and no query is executed.
- **AC-004** — Given a search with empty origin or destination, When I submit, Then client and server validation both reject it with a 400/field error.
- **AC-005** — Given results are shown, When I sort by departure time, Then order changes accordingly (if sorting implemented in MVP per FR-003).

## 5.2 Seats (FR-006–FR-010)

- **AC-006** — Given a trip with mixed availability, When I open seat selection, Then occupied/held seats are visibly non-selectable.
- **AC-007** — Given I select a seat, When I proceed, Then that seat is held for me and not selectable by another concurrent session.
- **AC-008** — Given two users click the same free seat simultaneously, When both submit, Then exactly one booking succeeds and the other receives a "seat no longer available" error (BR-006).
- **AC-009** — Given a hold expires before payment, When expiry passes, Then the seat returns to available and my incomplete booking is not confirmed.
- **AC-010** — Given I try to select more seats than the per-booking limit, When I submit, Then it is rejected with the limit stated (limit value: Q-07).

## 5.3 Passenger info & booking (FR-011–FR-014)

- **AC-011** — Given missing/invalid passenger fields, When I submit, Then validation errors appear and no booking is created.
- **AC-012** — Given valid passenger data and a held seat, When I confirm, Then a booking is persisted in a defined state with a unique PNR (FR-013, FR-014).
- **AC-013** — Given two bookings in the demo data, When generated, Then their PNRs are unique.
- **AC-014** — Given an invalid booking state transition (e.g., cancel a pending-unpaid booking per policy), When attempted via API, Then it is rejected (409/422) and logged.

## 5.4 Payment (FR-015–FR-017)

- **AC-015** — Given a booking awaiting payment, When I choose simulated cash payment, Then the booking becomes paid/confirmed and the UI states this is a demo payment.
- **AC-016** — Given a booking, When displayed, Then the total fare is computed from configuration and matches the fare shown at confirmation (BR-008).
- **AC-017** — Given the payment extension point, When inspected, Then booking logic depends on an interface, not a concrete gateway (NFR-019).

## 5.5 e-ticket & QR (FR-019–FR-022)

- **AC-018** — Given a confirmed booking, When I open the ticket, Then it shows PNR, train, route, date/time, coach/seat, passenger name(s), and fare.
- **AC-019** — Given the ticket QR, When scanned with a standard scanner, Then it yields data that staff validation can process (format: Q-14).
- **AC-020** — Given a cancelled booking, When the ticket is scanned/looked up, Then status shows "cancelled", not "valid".
- **AC-021** — Given my confirmed booking, When I revisit my bookings, Then I can re-open/print the same e-ticket.

## 5.6 Cancellation (FR-023–FR-026)

- **AC-022** — Given a cancellable booking, When I cancel, Then its seats become available immediately and the booking shows "cancelled" with a timestamp.
- **AC-023** — Given a booking outside the allowed cancellation window, When I attempt to cancel, Then it is rejected with the policy reason (policy: Q-17).

## 5.7 Access control (FR-038, NFR-011)

- **AC-024** — Given customer A's booking PNR, When customer B requests it (authenticated as B), Then B receives 403/404 (no data leak).
- **AC-025** — Given an unauthenticated request to a protected endpoint, When sent, Then it receives 401.
- **AC-026** — Given a customer-role token, When calling an admin endpoint, Then it receives 403.

## 5.8 Admin (FR-029–FR-034)

- **AC-027** — Given an admin creates a train with required fields, When saved, Then it appears in search setup and persists across restarts.
- **AC-028** — Given invalid admin input (missing fields, bad times), When submitted, Then it is rejected with structured errors.
- **AC-029** — Given seed/reset is run, Then the demo dataset is restored to a documented known state (idempotent).
- **AC-030** — Given an admin cancels a booking, Then seats release and the customer's ticket status reflects cancellation.

## 5.9 Staff validation (FR-035–FR-037)

- **AC-031** — Given a valid confirmed ticket for today's trip, When staff validate, Then the verdict is "valid" with trip and passenger details.
- **AC-031b** — Given a cancelled ticket, When validated, Then the verdict is "cancelled" (invalid for travel).
- **AC-032** — Given a valid ticket for a different date/train, When validated, Then the verdict indicates trip mismatch.
- **AC-033** — Given a garbage/unknown QR payload or unknown PNR, When validated, Then the verdict is "invalid" without server error (5xx).

## 5.10 Non-functional spot checks

- **AC-034** — Given the test suite runs, Then `npm test` and `npm run typecheck` pass with zero errors (AGENTS.md §7).
- **AC-035** — Given a 500-class error occurs, Then the client receives the JSON error envelope without stack traces (FR-040, NFR-018).
- **AC-036** — Given MongoDB is down, Then startup fails fast and runtime endpoints return structured 503 (NFR-008).
