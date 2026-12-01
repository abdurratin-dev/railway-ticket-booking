# UX-8 — Accessibility Requirements

Target: **WCAG 2.1 Level AA** ⏳ formal level pending Q-25 — AA is the working baseline (it matches NFR-017's aspiration and standard travel-industry practice). All rules below are requirements for implementation review unless marked stretch.

## 8.1 Perceivable

| #    | Requirement                                                                                                    | Applies to                            |
| ---- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| A-01 | Text contrast ≥ 4.5:1; UI/graphical objects ≥ 3:1 (§1.2 palette chosen to pass)                                | all                                   |
| A-02 | Status never by color alone: **icon + text + color** for booking states, verdicts, seat states                 | badges, seats (UX-2), verdicts (UX-5) |
| A-03 | Meaningful images/icons have accessible names; decorative icons `aria-hidden`                                  | buttons, cards                        |
| A-04 | QR image: `alt="Ticket QR code for booking {pnr}"`; PNR also present as text (scannable info never image-only) | e-ticket §3.7                         |
| A-05 | No text in images; live text scales to 200% zoom without clipping                                              | all                                   |
| A-06 | Videos/media (none MVP) captions — placeholder rule                                                            | —                                     |

## 8.2 Operable

| #    | Requirement                                                                                                                                                     | Applies to                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| A-07 | Full keyboard operation: every action reachable and operable via Tab/Enter/Space/arrows; no keyboard traps (modals trap focus but Tab cycles inside, ESC exits) | all flows                      |
| A-08 | Visible focus indicator on every interactive element (primary-600 ring, 2px/2px offset) — never `outline: none` without replacement                             | buttons, links, seats          |
| A-09 | Skip-to-content link as first tab focus                                                                                                                         | every page                     |
| A-10 | Touch targets ≥ 44×44px (WCAG 2.2 AA 2.5.5 as best practice); ≥24px spacing between adjacent targets                                                            | seats, icon buttons, tabs      |
| A-11 | Keyboard shortcuts: Enter submits forms; ESC closes modals/sheets; arrows navigate seat grid (roving tabindex) with announcements                               | forms, seat grid, staff verify |
| A-12 | No focus loss on async updates: after payment confirm/cancel, focus moves to result heading; after modal close, focus returns to trigger                        | payment, cancel modal          |
| A-13 | Nothing auto-plays audio/flash; no time-limits except hold countdown with **extend/notice** (accessibility: announce at 5min/1min, not per-second)              | hold countdown                 |
| A-14 | 200% zoom and 320px reflow: no horizontal page scroll except internal grids (seat grid, tables)                                                                 | §06                            |

## 8.3 Understandable

| #    | Requirement                                                                                                                                                  | Applies to                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| A-15 | Every input has a persistent `<label>` (placeholder is not a label); required fields marked `*` + `aria-required`                                            | all forms                               |
| A-16 | Errors: `aria-invalid`, linked via `aria-describedby`, text says how to fix (§07 copy); errors summarized at top on submit with focus to first invalid field | search, passenger, payment, admin forms |
| A-17 | Consistent navigation & layout across pages; predictable link behavior (external links marked)                                                               | shell                                   |
| A-18 | Plain language (NFR-016); jargon-free error codes in UI (codes live in `error.code` only)                                                                    | all copy                                |
| A-19 | Language declared (`lang="en"`), correct heading hierarchy (one h1/page, no skipped levels)                                                                  | all pages                               |

## 8.4 Robust

| #    | Requirement                                                                                                                                                    | Applies to              |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| A-20 | Valid, semantic HTML: buttons `<button>`, links `<a>`, lists/tables for structure; ARIA only where semantics missing ("no ARIA is better than bad ARIA")       | all                     |
| A-21 | Live regions: toasts `aria-live="polite"` (`assertive` for errors); staff verdict `aria-live="assertive"`; seat selection count `aria-live="polite"` debounced | toasts, verdicts, seats |
| A-22 | Dynamic components with correct roles: `role="dialog"` + `aria-modal` + labelled title; tabs `role="tablist/tab/tabpanel"`; stepper `aria-current="step"`      | modals, tabs, stepper   |
| A-23 | Status pills/badges expose full text to AT (no icon-only badges for state)                                                                                     | §1.2                    |
| A-24 | Works with screen readers tested: NVDA/VoiceOver pass on search → book → cancel and staff verify journeys                                                      | critical paths          |

## 8.5 Seat grid — accessible pattern (critical component)

- Container: `role="grid"` (or radiogroup per coach) with `aria-label="Coach A seat map"`.
- Each seat: `button` (not div) with `aria-label="Seat 12, available"` / "held, unavailable" / "booked, unavailable"; disabled seats keep focusable-but-`aria-disabled` if they must explain why (preferred: `aria-disabled` + explanation on focus).
- Selected: `aria-pressed="true"` + visible fill; legend text available to AT (not just swatches).
- Arrow-key navigation between seats; announce changes ("Seat 12 selected, 2 of 4") via debounced live region.
- Counts-only fallback (Q-12): steppers with `aria-label="Seats in sleeper class"` — inherently simpler; choose for a11y if map can't meet this bar.

## 8.6 Motion, contrast & preferences

- `prefers-reduced-motion`: disable shimmer/slide/transition durations (keep instant state changes).
- `prefers-color-scheme`: dark mode **out of MVP scope** (not in SRS) — light theme only; note as future FF (do not build untested half-dark styles).
- Forced-colors/Windows High Contrast: ensure borders/indicators don't rely on background fills alone (seat states use borders + patterns).

## 8.7 Verification (each phase, AGENTS.md §7)

1. **Automated:** axe-core (or Lighthouse a11y) on key pages — zero serious/critical violations as CI gate (tooling ties to D7).
2. **Keyboard pass:** manual checklist — search, seat select, passenger form, pay, cancel, admin table CRUD, staff verify.
3. **Screen reader spot-check:** NVDA+Firefox, VoiceOver+Safari on the two critical journeys.
4. **Zoom/reflow:** 200% zoom + 320px width check per page.
5. Findings tracked as issues with severity; regressions fixed with the feature (AGENTS.md §7 bugfix rule).
