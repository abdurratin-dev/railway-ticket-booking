# UX-3 — Customer Page Wireframes

ASCII wireframes (desktop unless noted). Serves US-001…US-016. Components referenced from UX-2. All pages: header (UX-2 §2.3) + footer; mobile variants per UX-6.

Legend: `[ ]` interactive · `▼` dropdown · `…` truncated content

## 3.1 Home / Search — `GET /` (US-001, FR-001)

```
┌────────────────────────────────────────────────────────────────┐
│ 🚆 RailBook    Search   My bookings    [👤 Sign in]            │  ← header
├────────────────────────────────────────────────────────────────┤
│ ╭────────────── HERO (primary-900 gradient) ─────────────────╮ │
│ │  Find your train                                            │ │
│ │  ┌──────────┐ ⇄ ┌──────────┐  ┌──────────┐  [🔍 Search]    │ │  ← SearchBar
│ │  │ From ▼   │   │ To ▼     │  │ Date 📅  │  (primary, lg)  │ │
│ │  └──────────┘   └──────────┘  └──────────┘                  │ │
│ ╰─────────────────────────────────────────────────────────────╯ │
│                                                                │
│  Popular routes          ← optional seed-driven chips (Q-10)   │
│  [Dhaka → Chittagong] [Dhaka → Sylhet] […]                     │
│                                                                │
│  How it works                                                       │
│  ① Search  ② Pick seats  ③ Pay (demo)  ④ Show QR at board       │
└────────────────────────────────────────────────────────────────┘
```

Mobile: hero headline 24px; SearchBar fields stack (From, swap-button, To, Date full-width); CTA full-width 48px.

## 3.2 Search results — `/search` (US-002, AC-002/003)

```
┌────────────────────────────────────────────────────────────────┐
│ 🚆 RailBook    Search   My bookings    [👤 Sign in]            │
├────────────────────────────────────────────────────────────────┤
│ ← Edit search  Dhaka → Chittagong · Fri, 15 Dec 2026   [Edit]  │  ← query summary
│ ┌ FILTERS ─────────┐  ┌ Train results (12) ─────────────────┐  │
│ │ Departure time   │  │ ┌──────────────────────────────────┐ │  │
│ │ □ 06–12  □ 12–18 │  │ │ 1230 Express Blue   ● 120 seats  │ │  │ ← TrainResultCard
│ │ Duration         │  │ │ 14:35 ──── 4h 20m ────▶ 18:55+1  │ │  │
│ │ □ Under 5h  (Q10)│  │ │ DHA · Dhaka    CTG · Chittagong  │ │  │
│ └──────────────────┘  │ │      [View schedule] [Select ▸]  │ │  │
│ (desktop sidebar;      │ └──────────────────────────────────┘ │  │
│  mobile: [Filters] bar)│ ┌──────────────────────────────────┐ │  │
│                        │ │ … more cards …                  │ │  │
│                        │ └──────────────────────────────────┘ │  │
│                        └──────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
```

- **Empty (AC-002):** illustration + "No trains on this route for that date." + [Change date] [Change route] → §07.
- **Past date (AC-003):** inline field error before any request.
- Sorting: "Sort: Departure ▼" above list (Q-10 confirms set).

## 3.3 Schedule detail — modal or `/trains/:id` (US-003)

```
┌─ Train 1230 · Express Blue ─────────────────────────── ✕ ──────┐
│  Daily · Valid 01 Nov 2026 – 28 Feb 2027                       │
│  ● Dhaka (DHA)          dep 14:35                              │
│  │   Feni (FEN)         arr 17:10 · dep 17:15                  │
│  │   Comilla (CLA)      arr 18:05 · dep 18:10                  │
│  ▼ Chittagong (CTG)     arr 18:55  (+1 day)                    │
│                                              [Select seats ▸]  │
└────────────────────────────────────────────────────────────────┘
```

## 3.4 Seat selection — step 1/4 (US-004/005, AC-006/007/010)

```
│ Stepper: ① Seats  ② Passengers  ③ Pay  ④ Ticket                │
├────────────────────────────────────────────────────────────────┤
│ ┌ Coach ──────────────────────┐  ┌ Your trip ────────────────┐ │
│ │ [A] [B] [C] [D]   (tabs)    │  │ 1230 · 15 Dec             │ │
│ │                              │  │ DHA 14:35 → CTG 18:55     │ │
│ │   ┌───────────────────┐     │  │ ⏱ Seats held 09:42        │ │ ← HoldCountdown
│ │   │ 1  2  3  4   A    │     │  │ Selected: A-12, A-13      │ │
│ │   │ 5  6  7  8        │     │  │                           │ │
│ │   │ 9 10 11 12  ← sel │     │  │ ┌── Fare summary ───────┐ │ │ ← sticky sidebar
│ │   │ …                 │     │  │ │ 2 seats × ৳650   1300 │ │ │    (mobile: bottom bar)
│ │   └───────────────────┘     │  │ │ Total        ৳1,300   │ │ │
│ │  Legend:                     │  │ └───────────────────────┘ │ │
│ │  ▢ free ▣ selected ▤ held ██ booked ▨ unavailable           │ │
│ └─────────────────────────────┘  │        [Continue ▸]        │ │
└────────────────────────────────────────────────────────────────┘
```

- Seat buttons: 44×44, `aria-label="Seat 12, coach A, available"`; held/booked `aria-disabled` (AC-006).
- Race lost (AC-008): toast "A-12 was just taken." + seat reverts + availability refresh.
- Count-only fallback if Q-12 decides against map: class rows + steppers, same sidebar.

## 3.5 Passengers — step 2/4 (US-006, AC-011)

```
│ Stepper: ①✓ Seats  ② Passengers  ③ Pay  ④ Ticket               │
├────────────────────────────────────────────────────────────────┤
│ ┌ Passenger · Seat A-12 ─────────────────────────────────────┐ │
│ │ Full name *                                                │ │
│ │ [Md Rahman                                  ]              │ │  ← error state:
│ │ ⚠ Enter the name as shown on ID (Q-09 may add more fields) │ │    red border + message
│ └────────────────────────────────────────────────────────────┘ │
│ ┌ Passenger · Seat A-13 ─────────────────────────────────────┐ │
│ │ Full name *  [Fatema Akter                          ]      │ │
│ └────────────────────────────────────────────────────────────┘ │
│ ← Back                    Fare: ৳1,300      [Continue ▸]       │
```

Mobile: cards stack; Continue in sticky bottom bar with fare.

## 3.6 Payment — step 3/4 (US-007/008, FR-015, Q-40)

```
│ Stepper: ①✓ Seats  ②✓ Passengers  ③ Pay  ④ Ticket               │
├────────────────────────────────────────────────────────────────┤
│ ┌ Payment method ────────────────────────────────────────────┐ │
│ │ ◉ Simulated cash                          [DEMO badge]     │ │  ← default MVP
│ │   No real money will be charged. Your ticket is issued     │ │
│ │   immediately.                                              │ │
│ │ ○ Card / Mobile wallet — via SSLCOMMERZ                     │ │  ← only if configured
│ │   [visa] [mastercard] [bKash]  You'll be redirected to      │ │    (Q-40; else disabled
│ │   complete payment securely.                                │ │     with "Coming soon")
│ └────────────────────────────────────────────────────────────┘ │
│ ┌ Order ─────────────────────────────────────────────────────┐ │
│ │ 1230 · Dhaka → Chittagong · 15 Dec 2026                    │ │
│ │ Seats A-12, A-13 · 2 passengers                            │ │
│ │ Total ৳1,300   (fare locked — BR-008)                      │ │
│ └────────────────────────────────────────────────────────────┘ │
│ ← Back    [Confirm & pay ৳1,300 ▸]      (loading → spinner)    │
└────────────────────────────────────────────────────────────────┘
```

- **SSLCOMMERZ path:** confirm → full-page redirect notice "Redirecting to secure payment…" → gateway → return → result page polls payment (API-5) → ticket.
- **Result page states:** success → auto-redirect ticket · pending → "Confirming payment…" spinner + refresh · failed → retry + "Try another method".

## 3.7 e-ticket — `/bookings/:pnr` (US-009/010, AC-018–021)

```
┌────────────────────────────────────────────────────────────────┐
│ ✅ Booking confirmed                                            │
│ ┌──────────────────────── E-TICKET ──────────────────────────┐ │
│ │  PNR: XR7K2M9Q          [confirmed ✓ pill]  [DEMO payment] │ │
│ │  ┌──────────────────────┐   Train 1230 · Express Blue       │ │
│ │  │      ▄▄▄▄▄▄▄▄▄      │   Dhaka (DHA)  dep 14:35          │ │
│ │  │      █ QR █ █      │   → Chittagong (CTG) arr 18:55 +1  │ │
│ │  │      ▀▀▀▀▀▀▀▀▀      │   Fri, 15 Dec 2026                 │ │
│ │  └──────────────────────┘   Seats: A-12, A-13               │ │
│ │                              Passengers:                    │ │
│ │                              · Md Rahman   — A-12           │ │
│ │                              · Fatema Akter — A-13          │ │
│ │                              Total: ৳1,300                  │ │
│ └────────────────────────────────────────────────────────────┘ │
│  [🖨 Print] [⬇ Download] [Share]      ← hidden/pending per Q-08│
│  ← My bookings                                                  │
└────────────────────────────────────────────────────────────────┘
```

Print stylesheet: A6-ish card, grayscale-safe (status = icon+text), QR ≥ 3cm, no header/footer/nav.

## 3.8 My bookings — `/account/my-bookings` (US-010, Q-03)

```
│ My bookings                                    [Upcoming ▾]     │
├────────────────────────────────────────────────────────────────┤
│ ┌ XR7K2M9Q  Dhaka → Chittagong · 15 Dec   [confirmed ✓]  ৳1,300 ›│
│ ┌ AB3P9L2X  Dhaka → Sylhet · 02 Dec        [cancelled ✗]  ৳ 800 ›│
│ (each row → detail page with ticket / cancel actions)          │
```

## 3.9 Cancellation — confirm modal (US-011/012, AC-022/023)

```
┌─ Cancel booking XR7K2M9Q? ──────────────────────────────── ✕ ──┐
│  Dhaka → Chittagong · 15 Dec 2026 · Seats A-12, A-13          │
│                                                                 │
│  ┌ Refund estimate ────────────────────────── (from            │
│  │ Fare paid        ৳1,300                 estimate API)      │
│  │ Cancellation fee − ৳130                 (Q-17 policy)      │
│  │ You'll receive    ৳1,170                                    │
│  └────────────────────────────────────────────────────────────┘ │
│  ⚠ This cannot be undone. Seats are released immediately.       │
│                                                                 │
│                      [Keep booking]  [Cancel & refund (danger)] │
└────────────────────────────────────────────────────────────────┘
```

- Blocked (AC-023): estimate shows `allowed: false` + reason; primary cancel button disabled with explanation (US-012).
- Success: modal closes → detail page shows `cancelled` pill + refund summary toast.

## 3.10 Auth — `/login`, `/register` (Q-03 ⏳)

```
┌──────────────────────────────────────────────┐
│  🚆 RailBook                                │
│  ┌──────────────────────────────────────┐   │
│  │  Welcome back                        │   │
│  │  Email *    [....................]   │   │  ← centered card,
│  │  Password * [....................]   │   │   400px, max-w
│  │  [.............show 👁..............] │   │
│  │  [ Sign in  (primary, full-width) ]  │   │
│  │  Forgot password?   New here? Sign up │   │
│  └──────────────────────────────────────┘   │
└──────────────────────────────────────────────┘
```

- 401 error → inline "Email or password is incorrect." (uniform — no enumeration).
- **Q-03 pending:** if guest booking approved, booking flow starts unauthenticated and auth prompt appears _after_ seat selection with resume ("Sign in to finish — your seats are held 09:42"). Do not build until decided.

## 3.11 Booking flow map (reference)

```mermaid
flowchart LR
    A[Home] --> B[Results]
    B --> C[Schedule modal]
    C --> D[Seats]
    D --> E[Passengers]
    E --> F[Payment]
    F -->|cash sim| G[Ticket]
    F -->|SSLCOMMERZ| H[Gateway redirect]
    H --> I[Result / polling]
    I --> G
    G --> J[My bookings]
    J -->|cancel| K[Confirm modal]
    K --> G
    D -.->|hold expiry| B
```

Each arrow = back-navigation preserves state (forms keep values; seat hold re-checked).
