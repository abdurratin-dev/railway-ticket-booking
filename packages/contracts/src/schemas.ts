import { z } from 'zod';

/**
 * Request schemas shared by frontend form validation and (from Phase 1)
 * backend endpoint validation (AGENTS.md §5 — every endpoint validated with
 * Zod; D6). Keep in lockstep with docs/04-api request tables.
 */

/** Station code as used in query params (e.g. "DHA"). */
export const stationCodeSchema = z
  .string()
  .trim()
  .min(1, 'This field is required')
  .max(8, 'Station codes are at most 8 characters');

/** ISO date `YYYY-MM-DD` (API-1 §4). */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD');

/**
 * GET /search query (API-3). Past-date rejection (AC-003) needs "today" and
 * is applied by the caller on top of this shape schema.
 */
export const searchQuerySchema = z
  .object({
    origin: stationCodeSchema,
    destination: stationCodeSchema,
    date: isoDateSchema,
  })
  .refine((value) => value.origin !== value.destination, {
    message: 'Origin and destination must be different',
    path: ['destination'],
  });

export type SearchQueryInput = z.infer<typeof searchQuerySchema>;

/** POST /auth/login (API-2). */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email')
    .max(254, 'Email is too long')
    .toLowerCase()
    .pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Enter your password'),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** POST /auth/register (API-2) — password min 8 ⏳ policy, max 72 (bcrypt). */
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email')
    .max(254, 'Email is too long')
    .toLowerCase()
    .pipe(z.email('Enter a valid email address')),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/**
 * Passenger name (API-4 `passengers[].name`, 2–100 chars). Additional
 * passenger fields ⏳ Q-09 — do not add until decided.
 */
export const passengerNameSchema = z
  .string()
  .trim()
  .min(2, 'Enter the name as shown on the ticket (2–100 characters)')
  .max(100, 'Name must be at most 100 characters');

/**
 * PNR as accepted by staff lookup and customer ticket pages.
 * Format ⏳ Q-43 — provisional: 8–12 alphanumeric uppercase (API-1 §4).
 */
export const pnrSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{8,12}$/, 'PNR is 8–12 letters and digits (e.g. XR7K2M9Q)');

export type PnrInput = z.infer<typeof pnrSchema>;

/**
 * Convert a Zod safeParse result into a field→message map for inline form
 * errors (UX-8 A-16: errors linked to fields, say how to fix).
 */
export function fieldErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_';
    // First error per field wins — the most relevant is usually first.
    if (errors[key] === undefined) errors[key] = issue.message;
  }
  return errors;
}
