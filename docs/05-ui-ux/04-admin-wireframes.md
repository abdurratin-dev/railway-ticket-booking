# UX-4 — Admin Dashboard Wireframes

Serves US-020…US-026, FR-029–FR-034. Admin role only (Q-02). Desktop-first (management tasks), but every screen degrades to mobile per UX-6.

## 4.1 Admin shell (all admin pages)

```
┌──────────────────────────────────────────────────────────────────────┐
│ 🚆 RailBook Admin                              [👤 Admin · ⚙ · 🚪] │
├────────────┬─────────────────────────────────────────────────────────┤
│ ▸ Overview │  Breadcrumb: Admin / Trains                             │
│ ▸ Trains   │  ┌───────────────────────────────────────────────────┐  │
│ ▸ Stations │  │  page content                                     │  │
│ ▸ Schedule │  │                                                   │  │
│ ▸ Bookings │  │                                                   │  │
│ ▸ Users    │  │                                                   │  │
│ ▸ Payments │  └───────────────────────────────────────────────────┘  │
│ ▸ Seed data│                                                          │
└────────────┴─────────────────────────────────────────────────────────┘
```

- Sidebar 240px, collapsible to icon rail (1024–1279px), drawer on mobile.
- Nav items gated by role; active item primary-100 bg + primary-700 text.
- Non-admin hitting `/admin/*` → full-page 403 (AC-026), not a broken shell.

## 4.2 Overview — `/admin` (FF-003 ⏳ Q-19 — metric set undecided)

```
│ Overview · Fri, 30 Nov 2026                                     [Refresh]│
├──────────────┬──────────────┬──────────────┬───────────────────────────┤
│ Bookings today│ Revenue today│ Cancellations│ Occupancy (today)         │  ← metric cards
│     42       │   ৳ 54,300   │      3       │  68%                      │   (placeholders
├──────────────┴──────────────┴──────────────┴───────────────────────────┤    until Q-19)
│ Recent bookings                                    [View all ›]        │
│ PNR · Route · Status · Time   (last 8 rows, Table component)          │
└──────────────────────────────────────────────────────────────────────┘
```

## 4.3 Trains — `/admin/trains` (US-020, AC-027/028)

```
│ Trains                                   [+ Add train]  [Search 🔍]   │
├──────────────────────────────────────────────────────────────────────┤
│ Number   Name             Type       Coaches   Seats   Actions       │
│ 1230     Express Blue     Express    4         320     [✎] [🗑]       │
│ 701      Parjatak Express Express    3         240     [✎] [🗑]       │
│ …                                                                     │
│ Showing 1–20 of 84                              ‹ 1 2 3 … 5 ›        │
```

- Delete blocked (BR-026/Q-34): 🗑 → modal "Train has 12 future bookings — block or disable instead?" (409 surfaced as explanation, not raw error).

### Train form (add/edit) — `/admin/trains/new`

```
│ + Add train                                                        [✕] │
├──────────────────────────────────────────────────────────────────────┤
│ Number * [1230      ]   Name * [Express Blue            ]             │
│ Type ▾ [Express]                                                     │
│ ── Coaches ───────────────────────────────────────────── [+ Add coach]│
│ Coach A · class ▾ Sleeper · seats [1..40]  [remove]                   │  ← repeatable rows
│ Coach B · class ▾ AC      · seats [1..40]  [remove]                   │
│         validation: duplicate seat codes → field error (AC-028)       │
│ ──────────────────────────────────────────────────────                │
│ [Cancel]                              [Save train]  ← sticky save bar │
```

Unsaved-changes indicator in header; 409 duplicate → inline error on Number field.

## 4.4 Schedules — `/admin/schedules` (US-021)

```
│ Schedules  Train ▾  From [📅] To [📅]          [+ Add schedule]       │
├──────────────────────────────────────────────────────────────────────┤
│ Train      Days              Stops   Valid from → to   Actions       │
│ 1230       Mon–Sun           4       01 Nov → 28 Feb   [✎] [🗑]       │
├──────────────────────────────────────────────────────────────────────┤
│ Schedule form: Train ▾ · Days [M T W T F S S toggles]                 │
│ Stops (ordered):  [station ▾] [arr] [dep] [+ stop]  ⌄⌄ reorder       │
│ Valid: [from 📅] [to 📅]                                              │
│ Validation: stop times monotonic → error under field; station must    │
│ exist (AC-028). Changes prospective only (BR-028) → info banner:      │
│ "Existing bookings are not affected."                                │
```

## 4.5 Bookings — `/admin/bookings` (US-022/023)

```
│ Bookings   [Search PNR/name 🔍] Status ▾  Date 📅  Train ▾   [Export] │
├──────────────────────────────────────────────────────────────────────┤
│ PNR        Route              Date       Status      Amount   Actions │
│ XR7K2M9Q   DHA → CTG          15 Dec     confirmed   ৳1,300   [View]  │
│ AB3P9L2X   DHA → SZL          02 Dec     cancelled   ৳ 800    [View]  │
│ …                                       ‹ 1 2 … ›                    │
└──────────────────────────────────────────────────────────────────────┘
```

### Booking detail — `/admin/bookings/:pnr`

Full Booking object (API-4 schema): trip, seats, passengers, payment timeline, audit timestamps.
Actions: **Cancel booking** (danger modal, reason required — admin variant body per API-7) · refund (⏳Q-41) · reprint ticket.
Ownership: admin bypasses AC-024 restriction by design (role gate).

## 4.6 Users — `/admin/users` (US-024, Q-02)

```
│ Users   [Search 🔍]  Role ▾ [All]                                 │
│ Name            Email               Role ▾      Status    Actions   │
│ Md Rahman       m.r@example.com     customer    active    [✎]       │
│ Station Master  s.m@example.com     staff       active    [✎]       │
│ [✎] opens modal: Role ▾ (customer/staff/admin) · Status ▾          │
│ · Demoting last admin → blocked (409 LAST_ADMIN as inline error)    │
│ · Self-demotion warns: "You'll lose admin access."                 │
```

## 4.7 Seed / reset — `/admin/seed` (US-025, AC-029)

```
│ Seed demo data                                                     │
│ ⚠ Replaces demo data in this environment. Not available when        │
│   ALLOW_SEED is off (409 → explains the guard).                     │
│ Dataset: ◉ demo-small (10 trains, 200 bookings)                     │
│          ○ demo-full (84 trains, 5,000 bookings)                    │
│ [Reset data (danger)]  → confirm modal with dataset summary         │
│ → success toast: "Seeded: 84 trains, 12 stations, 5,000 bookings"  │
```

## 4.8 Payments — `/admin/payments` (API-7 §7.6)

Filterable table (status, method, PNR). Row → detail with gateway ref, timestamps; **Refund** action enabled only when ⏳Q-41 resolves (else hidden with tooltip "Refund flow pending").

## 4.9 Admin table patterns (all list screens)

- URL-synced filters (shareable/back-button works).
- Row actions as icon buttons + tooltips; destructive ones always confirm.
- Server errors: toast + row-level banner; 401 session expiry → redirect login with return URL.
- Mobile: table → stacked cards (UX-6 §6.4); filters → bottom sheet.
