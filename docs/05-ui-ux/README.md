# 05 — UI/UX Design Specifications

Design system and wireframes for the Railway Ticket Booking Application. Derived from `docs/01-requirements/` (SRS) and constrained by AGENTS.md §4 (Tailwind CSS only).

| Doc  | File                                                     | Contents                                                           |
| ---- | -------------------------------------------------------- | ------------------------------------------------------------------ |
| UX-1 | [01-design-system.md](./01-design-system.md)             | Color palette, typography, spacing, elevation, iconography, motion |
| UX-2 | [02-component-inventory.md](./02-component-inventory.md) | Reusable components, variants, states                              |
| UX-3 | [03-customer-wireframes.md](./03-customer-wireframes.md) | Customer journey page wireframes (ASCII)                           |
| UX-4 | [04-admin-wireframes.md](./04-admin-wireframes.md)       | Admin dashboard wireframes                                         |
| UX-5 | [05-staff-verification.md](./05-staff-verification.md)   | Staff ticket verification interface                                |
| UX-6 | [06-responsive-layouts.md](./06-responsive-layouts.md)   | Mobile/desktop breakpoints, grids, navigation                      |
| UX-7 | [07-ui-states.md](./07-ui-states.md)                     | Loading / empty / error / success states                           |
| UX-8 | [08-accessibility.md](./08-accessibility.md)             | Accessibility requirements                                         |

**Status:** Design specs only — no code (AGENTS.md §10).
Design tokens are specified as Tailwind-compatible values so implementation maps 1:1 (e.g., `--color-primary-600` → `colors.primary[600]`).

**Governing UX principles** (from SRS): clarity over cleverness · one obvious primary action per screen · plain language (NFR-016) · mobile-first (NFR-015) · errors always say what to do next (NFR-018) · demo honesty — simulated cash and demo data always labeled (FR-015, A-01).

**Open decisions affecting design** (⚠️ do not finalize without answers): Q-03 (guest vs account), Q-10 (filters), Q-12 (seat map vs counts), Q-17 (cancellation copy), Q-25 (WCAG level), Q-32 (currency/format), Q-40 (SSLCOMMERZ in MVP → payment screen scope).
