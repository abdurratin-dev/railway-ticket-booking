# UX-2 — Reusable Component Inventory

Single source of truth for UI components. Each component: variants, states, and the FR/AC it serves. Implementation maps to `src/components/ui/` primitives + `src/features/*/` composites (ARC-2 §2.3). All components must satisfy §08 accessibility rules.

## 2.1 Primitives

### Button

Variants: `primary` (primary-600), `secondary` (white + border), `ghost`, `danger`, `link`.
Sizes: `sm` 32px, `md` 40px, `lg` 48px (touch target ≥44px on mobile — min-height 44 for `md` on coarse pointers).
States: default · hover · active · **focus-visible ring** (2px primary-600, 2px offset) · disabled (40% opacity, no pointer) · **loading** (spinner replaces label, width preserved, `aria-busy`).
Rules: one `primary` per screen section; full-width on mobile forms; icon+label allowed, icon-only requires `aria-label`.

### Input / Textarea / Select

States: default (1px `neutral-200` border) · hover · focus (primary-600 ring) · error (danger-600 border + icon) · disabled · read-only.
Structure: label above (14/600), field, hint or error below (12px) — error text in danger-600, linked via `aria-describedby`. Required marked with `*` + `aria-required`.
Date input: native date picker + visible format hint. Currency/amount inputs: `tabular-nums`, read-only when server-computed (BR-018).

### Checkbox / Radio / Toggle

44px hit area; label clickable; used for filters (Q-10), seat classes, payment method selection (radio cards — see below).

### Badge / Status pill

Variants mirror booking states: `pending` (warning), `confirming` (info), `confirmed` (success), `failed`/`cancelled` (danger), `expired` (neutral).
Always **icon + text + color**. Used in lists, tickets, admin tables (§1.2 semantic rule).

### Card

White surface, `radius-md`, `shadow-1`, hover `shadow-2` when interactive. Card header (H2 + optional action), body (`space-4`), footer (actions right-aligned).

### Table (admin)

Header: 14/600 `neutral-600`, sticky on scroll. Rows: 48px min, `neutral-100` divider, hover tint. Numeric columns right-aligned `tabular-nums`. Actions: icon buttons with tooltips. Mobile: transform to stacked cards (§06).

### Pagination

Prev/next + page numbers (desktop); "Load more" or page dropdown (mobile). Shows "Showing X of Y" (`meta.total` from API-1). ⏳ offset-based per D8.

### Modal / Dialog

`shadow-3`, `radius-lg`, max-width 480px (confirm) / 640px (forms). Focus trapped, ESC closes, backdrop click closes (except destructive flows where "Cancel" is explicit). Destructive confirmations: danger button + consequence statement (e.g., cancellation fee — Q-17 copy).

### Bottom sheet (mobile)

Same content as modal, slides up, `radius-lg` top, drag handle; used for filters and payment method on mobile.

### Toast

Top-right (desktop) / top-center (mobile), 4s auto-dismiss (errors persist), `aria-live="polite"` (`assertive` for errors). Variants: success (check), error (x), info. Contains action link where relevant ("View ticket").

### Skeleton

Pulse-shimmer blocks mirroring final layout (cards, table rows, ticket). Used for all >200ms loads (§07).

### Tabs / Segmented control

For admin sections and booking steps. Active: primary-600 underline or filled pill; keyboard arrow navigation, `role="tablist"`.

### Tooltip / Popover

Hover+focus triggered, 12px caption; never the only source of information.

## 2.2 Domain composites

### Search form (`SearchBar`)

Fields: Origin, Destination, Date, (optional filters ⏳ Q-10). Swap button between origin/destination (44px, icon). Desktop: horizontal single row inside hero card; mobile: stacked 2×2 grid. Submit: primary button "Search trains". Inline validation (AC-004). Serves US-001, FR-005.

### Train result card

```
┌──────────────────────────────────────────────────┐
│ 1230  Express Blue        ● 120 seats available │
│ 14:35 ──────── 4h 20m ────────▶ 18:55  +1 day    │
│ DHA · Dhaka              CTG · Chittagong       │
│                        [ View schedule ] [ Select ]│
└──────────────────────────────────────────────────┘
```

Times `tabular-nums`, duration center with line, "+1 day" chip (EC-008), availability as text+color. Whole card clickable → keyboard accessible. Serves US-001/002/003.

### Seat selector (⏳ Q-12 — counts fallback variant below)

Coach tabs (A/B/C…) + seat grid: 44×44 seat buttons with seat number; states: available (white/green border), selected (primary-600 filled), held (warning hatch, disabled), booked (neutral fill, disabled, `aria-disabled`), out-of-service (danger hatch). Legend always visible. Selection counter + "N of M seats" (Q-07 limit). **Counts-only fallback:** per-class rows with "42 available" + stepper — use if Q-12 rejects the map. Serves US-004, AC-006/007/010.

### Passenger form card

One card per seat: header "Seat A-12", fields per Q-09 (name required now). Add/remove follows seat selection. Validation inline on blur+submit. Serves US-006, AC-011.

### Fare summary (sticky)

Line items (base fare × seats, adjustments — formula Q-13), total (H2, `tabular-nums`). Server-authoritative; "Fare locked at booking" note (BR-008). Desktop: sticky sidebar during booking; mobile: sticky bottom bar showing total + primary action. Serves US-007, AC-016.

### Hold countdown

Warning-soft pill: "Seats held · 09:42 left" + thin progress bar. Announced to screen readers only at thresholds (not every second). Expiry → auto-refresh availability + toast (AC-009). Serves US-005, FR-010.

### Payment method card (radio cards)

| Option                            | Notes                                                                                    |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| Simulated cash **[DEMO]**         | Default in MVP; sub-copy "No real money will be charged" (FR-015)                        |
| Card / Mobile wallet (SSLCOMMERZ) | Shown only if gateway configured (Q-40); logo row + "You'll be redirected to SSLCOMMERZ" |

Disabled cards show reason ("Online payment coming soon") instead of hiding (manages expectations, US-015). Serves US-008, FR-015/017.

### E-ticket card

Print-friendly: PNR (large mono), QR (160px, min quiet zone), train/journey/passenger/seat grid, fare, status pill, "Demo payment" badge if simulated. Actions: Print, Download (PDF ⏳ Q-08 scope), Show QR fullscreen (staff scanning). Status changes reflect live (AC-020). Serves US-009/010.

### Booking list row

PNR · route · date · status pill · fare · chevron → detail. Mobile: two-line stacked. Serves US-010.

### Verification result card (staff)

Full-bleed verdict banner (icon + word + color): **VALID** success · **CANCELLED/NOT_CONFIRMED** danger · **TRIP_MISMATCH** info · **INVALID** neutral-danger. Body: PNR, trip, passengers/seat list (Q-02 scope), checked-at time, "Inspect" action (if Q-20). Large type — readable at arm's length. Serves US-030/031, AC-031–033.

### Scan input (staff)

Two tabs: **Scan QR** (camera via `getUserMedia` ⏳ A-07/Q-30 — manual entry is the guaranteed path) / **Enter PNR** (auto-format input, submit on Enter). Recent verifications list (session-local). Serves US-030.

### Admin metric card (FF-003 ⏳ Q-19)

Label, big number (`tabular-nums`), delta hint. Placeholder — metric set undecided.

### Admin form (train/schedule/station)

Two-column desktop / stacked mobile; repeatable rows for stops and seats (add/remove with undo-friendly patterns); sticky save bar with unsaved-changes indicator; server-side errors mapped to fields (AC-028).

## 2.3 Layout components

| Component                  | Notes                                                                                                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **App header**             | Logo → home; desktop: nav links (Search, My bookings, Staff, Admin by role) + account menu; mobile: logo + hamburger → sheet menu. Sticky, 64px, white, bottom border. |
| **Footer**                 | Compact: links, "Demo project" disclaimer (A-01).                                                                                                                      |
| **Page hero**              | Home/search pages only: primary-900 gradient, headline + SearchBar.                                                                                                    |
| **Stepper** (booking flow) | `Seats → Passengers → Pay → Ticket`; current = primary-600, done = check, future = neutral. Mobile: compact "Step 2 of 4" + bar.                                       |
| **Breadcrumb**             | Admin + deep pages only.                                                                                                                                               |
| **Skip link**              | "Skip to main content" — first tab stop (§08).                                                                                                                         |
