/**
 * Formatting helpers — every date/time/currency string in the UI flows
 * through here (UX-1 §1.8), so pending decisions (⏳ Q-32 currency,
 * A-03 locale) change in exactly one place.
 */

/** Current local date as `YYYY-MM-DD`. */
export function todayISO(): string {
  return toISODate(new Date());
}

/** Format a Date as local `YYYY-MM-DD` (avoids UTC off-by-one). */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Add days to an ISO date, returning `YYYY-MM-DD`. */
export function addDaysISO(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Parse `YYYY-MM-DD` as a local date (noon anchor guards DST edges). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  // Non-null by regex contract; components validate at call sites.
  return new Date((y ?? 2000) - 0, (m ?? 1) - 1, d ?? 1, 12, 0, 0);
}

/** `Fri, 15 Dec 2026` — UI date format (UX-1 §1.8). */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseISODate(iso));
}

/** `15 Dec` — compact date for tables and rows. */
export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(
    parseISODate(iso),
  );
}

/** `Fri, 15 Dec 2026, 14:35` — timestamps (createdAt, checkedAt). */
export function formatDateTime(rfc3339: string): string {
  const date = new Date(rfc3339);
  if (Number.isNaN(date.getTime())) return rfc3339;
  const day = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return `${day}, ${formatTimeOfDay(date)}`;
}

/** `14:35` — 24h clock (UX-1 §1.8; locale pending A-03). */
export function formatTime(hhmm: string): string {
  return hhmm;
}

function formatTimeOfDay(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** `4h 20m` / `45m` — duration from minutes. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** `09:42` — countdown clock from remaining seconds. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/**
 * `৳ 1,300.00` — PROVISIONAL currency format.
 * ⏳ Q-32 (currency) is unresolved; this pattern is illustrative only
 * (UX-1 §1.8). All amounts pass through here so the final decision is a
 * one-line change.
 */
export function formatCurrency(amount: number, _currency = 'BDT'): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `৳ ${formatted}`;
}

/** True when `iso` is strictly before today (AC-003 past-date check). */
export function isPastDate(iso: string): boolean {
  return iso < todayISO();
}
