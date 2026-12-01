# UX-5 — Staff Ticket Verification Interface

Serves US-030…US-033, FR-035–FR-037, AC-031–AC-033. Role: `staff` (or admin).

## 5.1 Design constraints

- **Speed over everything:** one screen, no navigation needed; verdict readable at arm's length (~60cm) and in sunlight (large type, high contrast).
- **Mobile-first:** staff walk the platform with a phone; desktop is secondary (manual PNR entry at a desk).
- **Offline-tolerance:** ⏳ Q-30 open — MVP assumes connectivity; UI must degrade with clear "Cannot reach server" error (§07), never a frozen spinner.
- Manual PNR entry is the guaranteed path; camera scan requires HTTPS + permission handling (A-07).

## 5.2 Verification home — `/staff/verify`

```
┌────────────────────────────────────────────────────────────────┐
│ 🚆 RailBook · Staff                     [👤 Checker · 🚪]     │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌ Tabs ──────────────────────────────────────────────────┐   │
│  │ [📷 Scan QR]   [⌨ Enter PNR]                           │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                │
│  ── Scan tab ─────────────────────────────────────────────     │
│  ┌────────────────────────────────────────────────┐            │
│  │            ▢ viewfinder ▢                      │            │
│  │       (camera preview, auto-detect)            │            │
│  └────────────────────────────────────────────────┘            │
│  Camera blocked? [Enter PNR manually]                          │
│                                                                │
│  ── PNR tab (fallback / desktop) ─────────────────────────     │
│  PNR * [XR7K2M9Q____]  [Verify ▸]     (Enter submits)          │
│                                                                │
│  Recent (this session)                                         │
│  ✓ XR7K2M9Q   valid        14:02                               │
│  ✗ ZZ1Q0Q0Q   invalid      14:01                               │
└────────────────────────────────────────────────────────────────┘
```

- PNR input: auto-uppercase, format hint (Q-43), 44px height, submit on Enter.
- Recent list is session-local (no storage) — quick re-check without re-scanning.

## 5.3 Verdict result (inline card, replaces tabs)

```
┌────────────────────────────────────────────────────────────────┐
│ ╔══════════════════════════════════════════════════════════╗   │
│ ║  ✔ VALID            XR7K2M9Q           Fri, 15 Dec 14:02║   │  ← banner:
│ ╚══════════════════════════════════════════════════════════╝   │     full-bleed success bg,
│                                                                │     24px bold word
│  Train 1230 · Express Blue                                     │
│  Dhaka (DHA) 14:35 → Chittagong (CTG) 18:55                    │
│  ──────────────────────────────────────────                    │
│  Passengers                                                    │
│  ● Md Rahman      Seat A-12                                    │
│  ● Fatema Akter   Seat A-13                                    │
│  ──────────────────────────────────────────                    │
│  [Inspect ticket]  ← only if Q-20 adopted                      │
│  [Scan next ✕]     (clears, refocuses camera/input)           │
└────────────────────────────────────────────────────────────────┘
```

### Verdict matrix (visual + copy)

| Verdict (API)   | Banner           | Color       | Message copy                                                     |
| --------------- | ---------------- | ----------- | ---------------------------------------------------------------- |
| `VALID`         | ✔ VALID          | success-600 | "Ticket confirmed for this trip."                                |
| `CANCELLED`     | ✕ CANCELLED      | danger-600  | "This booking was cancelled. Do not accept."                     |
| `NOT_CONFIRMED` | ⚠ NOT CONFIRMED  | warning-600 | "Payment not completed (pending)."                               |
| `TRIP_MISMATCH` | ⚠ DIFFERENT TRIP | info-500    | "Valid ticket, but for {date}/{train} — not this trip." (AC-032) |
| `INVALID`       | ✕ INVALID        | danger-600  | "Ticket not found — check the code." (AC-033)                    |

- All verdicts: icon + word + color (never color alone), message below, `aria-live="assertive"` so screen readers announce immediately.
- Server/network failure ≠ verdict: red banner "Cannot reach server. Check connection and retry." + [Retry] (§07) — distinct from INVALID.

## 5.4 Flow

```mermaid
flowchart LR
    A[Open /staff/verify] --> B{Scan or PNR?}
    B --> C[Camera detect / submit]
    C --> D[Loading 500ms target]
    D --> E{Verdict}
    E --> F[✔ VALID - hold screen]
    E --> G[✘/⚠ banner + reason]
    E --> H[Network error + retry]
    F --> I[Scan next - auto clear]
    G --> I
    H --> C
```

## 5.5 Interaction details

- After a verdict, input/camera auto-resets for the next passenger (no taps needed); physical Bluetooth scanners work as keyboard-wedge (input → Enter triggers verify).
- No verdicts persist beyond session unless Q-20 inspect-marking lands (then "Inspect" writes and shows ✓ timestamp).
- Rate/abuse: 429 → "Too many checks — wait a moment." (API-1 §7).
- Staff never see payment details — only passenger name + seat (Q-02 permission scope ⏳).
