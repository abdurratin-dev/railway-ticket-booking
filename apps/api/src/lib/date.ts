/**
 * ISO date helpers — the API contract uses `YYYY-MM-DD` strings (API-1 §4)
 * while schedules store UTC midnight Date values.
 */

/** Date → `YYYY-MM-DD` (UTC). */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** `YYYY-MM-DD` → UTC midnight Date. Schema validation runs first. */
export function fromIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
