# UX-6 — Responsive Layouts (Mobile & Desktop)

Mobile-first: design at 360px, enhance upward. Serves NFR-015 (responsive), NFR-016 (usability).

## 6.1 Breakpoints (Tailwind defaults)

| Token | Min-width | Target                                                   |
| ----- | --------- | -------------------------------------------------------- |
| `sm`  | 640px     | large phones (landscape)                                 |
| `md`  | 768px     | tablets                                                  |
| `lg`  | 1024px    | small laptops → **desktop layouts activate**             |
| `xl`  | 1280px    | laptops — max content width caps here                    |
| `2xl` | 1536px    | large monitors — extra whitespace only, no wider content |

**Content max-width:** 1200px centered (`max-w-6xl`); prose 65ch. Touch targets ≥44px at all sizes (§08).

## 6.2 Page grid by breakpoint

| Page         | 360–639                                                 | 640–1023                   | 1024+                                         |
| ------------ | ------------------------------------------------------- | -------------------------- | --------------------------------------------- |
| Home/search  | stacked fields, full-width CTA                          | 2-col form in hero         | hero + horizontal form row                    |
| Results      | cards full-width, no sidebar, `[Filters]` bar           | 2-col grid                 | filters sidebar 240px + list                  |
| Seats        | coach tabs scroll-x, grid fit-width, legend collapsible | grid + summary below       | grid + **sticky right sidebar** (trip + fare) |
| Passengers   | stacked cards                                           | 2-col cards                | 2-col + sticky fare rail                      |
| Payment      | stacked, sticky bottom bar (total + CTA)                | 2-col method + order       | method list left, order card right (sticky)   |
| Ticket       | single column, QR 160px                                 | centered card              | centered card + actions row                   |
| Admin shell  | hamburger → drawer, tables → cards                      | icon-rail sidebar + tables | 240px sidebar + full tables                   |
| Staff verify | full-width camera/PIR input, big verdict                | centered 640px column      | centered 640px column                         |

## 6.3 Navigation model

```mermaid
flowchart TB
    subgraph Mobile["Mobile (<1024)"]
        M1[Header: logo + hamburger] --> M2[Sheet menu: Search · My bookings · Staff · Admin · Account]
        M1 --> M3[Booking flow: back arrow + stepper]
        M3 --> M4[Sticky bottom bar: fare + primary CTA]
    end
    subgraph Desktop["Desktop (≥1024)"]
        D1[Header: logo + inline nav + account menu] --> D2[Content grid]
        D1 --> D3[Booking flow: stepper top + sticky fare sidebar]
    end
```

- **Header:** sticky, 64px, white/`shadow-1` after scroll. Nav items filtered by role (Admin hidden for customers — server still enforces, §08 note: UI gating is cosmetic).
- **Back behavior:** booking flow back buttons preserve form state; browser back never loses held seats (hold persists server-side until expiry, AC-009).
- **Bottom bar** (mobile booking): 64px, safe-area inset padding (`env(safe-area-inset-bottom)`), total (tabular) + CTA; hides when keyboard open if it would cover fields.

## 6.4 Responsive patterns

- **Tables → cards (admin, <768):** each row renders as a card with label/value pairs; primary action visible, secondary in overflow.
- **Filter → bottom sheet (<768):** same controls, apply/reset footer.
- **Seat grid:** cells stay ≥44px via horizontal scroll within coach (never shrink below target size — §08).
- **Fare summary:** sidebar (lg+) → inline card (md) → sticky bottom bar (mobile).
- **Modals → bottom sheets (<640):** dialogs become sheets with drag handle (same focus-trap logic).
- **E-ticket:** single column always; actions wrap below ticket.

## 6.5 Orientation & input

- Works in portrait & landscape; no horizontal page scroll at 360px (internal scrollers only for seat grid, tabs, tables).
- All functionality operable by touch, keyboard, and mouse (§08); hover-only affordances (tooltips) duplicated on focus/tap.
- Zoom not disabled (`user-scalable` untouched) — 200% zoom must not break layouts (§08).
