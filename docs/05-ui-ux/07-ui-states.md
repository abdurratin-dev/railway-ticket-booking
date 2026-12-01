# UX-7 — Loading, Empty, Error, Success States

Every screen and async component defines four states. Serves NFR-018 (recoverable errors), FR-040, AC-002/009/033/036, §05-error-handling mapping.

## 7.1 State matrix (page-level)

| Screen                | Loading                                      | Empty                                                                                    | Error                                                                                              | Success                                                  |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Home                  | — (static)                                   | —                                                                                        | —                                                                                                  | —                                                        |
| Results               | skeleton cards ×5, filters disabled          | **AC-002**: illustration + "No trains on this date/route" + [Change date] [Change route] | banner: retry + [Edit search] (400 inline on fields)                                               | list renders                                             |
| Schedule modal        | skeleton rows                                | "Schedule unavailable"                                                                   | retry inline                                                                                       | rows                                                     |
| Seat selection        | skeleton grid + "Checking seats…"            | "No seats left" → back to results + toast                                                | seat fetch fails → retry block; **race lost**: toast "A-12 was just taken" + seat reverts (AC-008) | selection shown in summary                               |
| Hold expiry           | —                                            | —                                                                                        | —                                                                                                  | toast "Hold expired — seats released" → refresh (AC-009) |
| Passengers            | —                                            | — (form is initial)                                                                      | field errors inline                                                                                | —                                                        |
| Payment (initiate)    | button spinner, page locked (no double-tap)  | —                                                                                        | modal/banner with retry + "pay another way"                                                        | redirect notice                                          |
| Payment (return/poll) | "Confirming payment…" spinner + auto-refresh | —                                                                                        | "Payment failed" + [Try again] [Use another method]                                                | → ticket                                                 |
| Ticket                | skeleton ticket                              | —                                                                                        | 409 "Ticket not ready yet" → booking detail                                                        | confirmed banner (§3.7)                                  |
| My bookings           | skeleton rows                                | **first-time**: "No bookings yet" + [Search trains]                                      | retry banner                                                                                       | rows                                                     |
| Cancellation          | button spinner                               | —                                                                                        | 409/422 → inline reason in modal (US-012)                                                          | modal closes + toast + status pill flips                 |
| Staff verify          | "Checking…" (500ms target)                   | prompt to scan/enter                                                                     | **network**: distinct red banner + [Retry] ≠ INVALID (AC-033)                                      | verdict banner (UX-5)                                    |
| Admin lists           | skeleton table                               | "No records" + [+ Add]                                                                   | retry banner; 401 → login redirect; 403 → 403 page                                                 | rows                                                     |
| Admin forms           | save spinner                                 | —                                                                                        | field-mapped server errors (AC-028)                                                                | toast "Saved" + redirect/updated row                     |
| Seed                  | button spinner + progress note               | —                                                                                        | 409 guard → explanation, not raw code                                                              | toast with counts (AC-029)                               |

## 7.2 Component-level rules

### Loading

- Skeletons mirror final layout (no spinner-only for lists); shimmer respects `prefers-reduced-motion` (static gray).
- Buttons: loading state keeps label width, adds spinner, sets `aria-busy`, blocks re-submission (prevents EC-018 double-submit).
- > 10s: show "Still working…" + cancel option for payment redirects.
- Route transitions: no full-page loader for client navigation <200ms.

### Empty

- Always illustration/icon + **explanation** + **primary next action** (never a bare "No data").
- Distinguish first-use ("No bookings yet — start by searching") from filtered-no-result ("No trains match — clear filters").

### Error

- Hierarchy: field errors inline · operation errors as toast/banner · session errors as full-page (401/403).
- Copy template: _what happened_ + _what to do_ (NFR-018). Map API `error.code` → friendly copy table (shared in `packages/contracts`); fallback: "Something went wrong. Please try again." + request ID if present.
- Never show: stack traces, `error.code` raw, HTTP jargon, gateway payloads (§05).
- 503 (DB down, AC-036): full-page maintenance card with retry — distinct from validation errors.
- Retry where idempotent; payment/b booking actions show state instead of blind retry (server is source of truth).

### Success

- Confirmations are **visible and durable**: toast for transient info; persistent banner/pill for state changes (booking confirmed, cancelled).
- Post-action guidance: "What's next?" line (e.g., confirmed → "Show QR to the ticket checker").
- Destructive success (cancel) states the consequence + reversal impossibility (BR-014).

## 7.3 Microcopy table (selected, from ACs)

| Situation               | Copy                                                       |
| ----------------------- | ---------------------------------------------------------- |
| Seat lost (AC-008)      | "A-12 was just taken. Pick another seat."                  |
| No results (AC-002)     | "No trains on {route} for {date}." + suggestions           |
| Past date (AC-003)      | "Choose today or a future date."                           |
| Hold expired (AC-009)   | "Your seat hold expired — seats are available again."      |
| Payment pending         | "Waiting for confirmation from the payment provider…"      |
| Cancel success (AC-022) | "Booking cancelled. {refund} will be returned per policy." |
| Cancel blocked (AC-023) | "Cancellation closed: {reason from policy}."               |
| Invalid scan (AC-033)   | "Ticket not found. Check the code and try again."          |
| Demo payment (FR-015)   | "Demo payment — no money was charged."                     |
