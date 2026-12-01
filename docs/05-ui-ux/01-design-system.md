# UX-1 — Design System: Color, Typography, Spacing, Motion

## 1.1 Design direction

**Modern professional transit aesthetic:** clean white surfaces, deep rail-blue as brand anchor, generous whitespace, clear typographic hierarchy, status colors used consistently with booking states (ARC-4). Optimized for quick scanning (search results, seat choice) and trust (payment, ticket).

## 1.2 Color palette (Tailwind-compatible)

### Brand (primary — "rail blue")

| Token         | Hex       | Usage                                   |
| ------------- | --------- | --------------------------------------- |
| `primary-50`  | `#EEF4FF` | Selected backgrounds, subtle highlights |
| `primary-100` | `#DCE7FF` | Hover tints, chips                      |
| `primary-500` | `#3B6BE8` | Icons, links, secondary accents         |
| `primary-600` | `#2554D8` | **Primary buttons, focus rings, brand** |
| `primary-700` | `#1D43B0` | Button hover/active                     |
| `primary-900` | `#142C6E` | Headings on light, footer               |

Rationale: blue = trust/reliability (standard for travel/finance); distinct from status colors so "primary action" never competes with "success/error".

### Neutral (slate scale)

| Token         | Hex       | Usage                            |
| ------------- | --------- | -------------------------------- |
| `neutral-0`   | `#FFFFFF` | Cards, surfaces                  |
| `neutral-50`  | `#F8FAFC` | Page background                  |
| `neutral-100` | `#F1F5F9` | Borders, dividers, table stripes |
| `neutral-200` | `#E2E8F0` | Input borders                    |
| `neutral-400` | `#94A3B8` | Placeholder, disabled text       |
| `neutral-600` | `#475569` | Secondary text                   |
| `neutral-800` | `#1E293B` | Body text                        |
| `neutral-900` | `#0F172A` | Headings                         |

### Semantic / status (map 1:1 to booking states)

| Token             | Hex                   | Maps to                         | Usage                                             |
| ----------------- | --------------------- | ------------------------------- | ------------------------------------------------- |
| `success-500/600` | `#10B981` / `#059669` | `confirmed`, VALID verdict      | Success toasts, confirmed badges, available seats |
| `warning-500/600` | `#F59E0B` / `#D97706` | `pending` (hold), expiring soon | Hold countdown, warnings                          |
| `danger-500/600`  | `#EF4444` / `#DC2626` | `cancelled`, `failed`, INVALID  | Errors, destructive actions, booked seats         |
| `info-500`        | `#0EA5E9`             | `confirming`, TRIP_MISMATCH     | In-progress states                                |
| `neutral-seat`    | `#CBD5E1`             | `out_of_service`                | Hatched/disabled seats                            |

**Rules:**

- Status = color **+ icon + text** (never color alone — §08 accessibility).
- Contrast: all text ≥ 4.5:1 (AA); large/bold ≥ 3:1. `primary-600` on white = 5.9:1 ✓; white on `danger-600` = 4.8:1 ✓.
- Payment/demo badge uses `warning` palette so it reads as caution, not error.

## 1.3 Typography

**Font stack:** `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` (no custom font files needed for demo; Inter optional via `next/font` ⏳).

| Style          | Size / line-height      | Weight             | Usage                                              |
| -------------- | ----------------------- | ------------------ | -------------------------------------------------- |
| Display        | 30/36 px (mobile 24/30) | 700                | Page hero, search headline                         |
| H1             | 24/32                   | 700                | Page titles                                        |
| H2             | 20/28                   | 600                | Section titles, card titles                        |
| H3             | 16/24                   | 600                | Sub-sections                                       |
| Body           | 16/24                   | 400                | Primary copy, form inputs (16px prevents iOS zoom) |
| Body-sm        | 14/20                   | 400                | Secondary copy, table cells                        |
| Caption        | 12/16                   | 500                | Labels, timestamps, hints                          |
| Mono (tabular) | 14/20                   | 500 `tabular-nums` | PNR, fares, seat codes, times                      |

**Rules:** sentence case everywhere (no ALL CAPS except tiny status pills ≤ 2 words); max line length 65ch for prose; times/fares/PNR always tabular numerals so columns align.

## 1.4 Spacing scale (4px base — Tailwind defaults)

| Token      | Value | Usage                                   |
| ---------- | ----- | --------------------------------------- |
| `space-1`  | 4px   | Icon↔label gaps                         |
| `space-2`  | 8px   | Inline element gaps                     |
| `space-3`  | 12px  | Compact padding                         |
| `space-4`  | 16px  | **Default padding inside cards/inputs** |
| `space-6`  | 24px  | Between cards, form sections            |
| `space-8`  | 32px  | Section rhythm (desktop)                |
| `space-12` | 48px  | Page section separation                 |
| `space-16` | 64px  | Hero spacing (desktop)                  |

**Rules:** page horizontal padding: 16px mobile → 24px tablet → 32px desktop; touch targets ≥ 44×44px (§08); form field vertical gap 16px; card grid gap 16/24px.

## 1.5 Elevation & radius

| Token         | Value                             | Usage                   |
| ------------- | --------------------------------- | ----------------------- |
| `radius-sm`   | 6px                               | Inputs, buttons, badges |
| `radius-md`   | 10px                              | Cards                   |
| `radius-lg`   | 16px                              | Modals, sheets          |
| `radius-full` | 9999px                            | Pills, avatars          |
| `shadow-1`    | `0 1px 2px rgb(15 23 42 / .06)`   | Resting cards           |
| `shadow-2`    | `0 4px 12px rgb(15 23 42 / .08)`  | Hover cards, dropdowns  |
| `shadow-3`    | `0 12px 32px rgb(15 23 42 / .16)` | Modals, bottom sheets   |

Depth is subtle; borders (`neutral-200`) do most of the separation — keeps the UI light and print-friendly (e-ticket).

## 1.6 Iconography

- One family: **Lucide** (or equivalent geometric outline set ⏳ implementation choice), 20px default / 16px compact / 24px feature.
- Stroke 1.75px, `currentColor`. Icons never replace text labels for primary actions.
- Required icons: search, calendar, clock, train, map-pin, seat, user, ticket, qr-code, credit-card, wallet, check-circle, x-circle, alert-triangle, chevrons, menu, scan (camera), refresh, printer, download.

## 1.7 Motion

| Rule           | Value                                                                                  |
| -------------- | -------------------------------------------------------------------------------------- |
| Duration       | 120–200ms standard; nothing > 300ms                                                    |
| Easing         | `cubic-bezier(0.2, 0, 0, 1)` (ease-out)                                                |
| Allowed        | Button hover, skeleton shimmer, toast slide-in, page fade, seat selection pop, spinner |
| Forbidden      | Parallax, auto-carousels, scroll-jacking, attention-grabbing loops                     |
| Reduced motion | All non-essential motion disabled under `prefers-reduced-motion` (§08)                 |

Hold-countdown progress bar animates only its width (no pulsing) — urgency without anxiety (BR-004 copy depends on Q-06).

## 1.8 Voice & content rules

- Plain language, second person ("Select your seats", not "Initiate reservation protocol").
- Errors: what happened + how to fix (NFR-018) — e.g., "That seat was just taken. Pick another one." (AC-008).
- Demo labeling: simulated-cash option and seeded data carry a visible "Demo" badge (FR-015, A-01).
- Dates: `Fri, 15 Dec 2026` (UI) / ISO in data; times 24h (`14:35`) ⏳ locale pending A-03 (English-only).
- Currency format placeholder until **Q-32**: `৳ 1,250.00` pattern shown in wireframes is **illustrative only** — do not hardcode.
