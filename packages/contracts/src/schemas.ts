import { z } from 'zod';
import { DAYS_OF_WEEK, USER_ROLES, USER_STATUSES } from './dto';

/**
 * Request schemas shared by frontend form validation and (from Phase 1)
 * backend endpoint validation (AGENTS.md §5 — every endpoint validated with
 * Zod; D6). Keep in lockstep with docs/04-api request tables.
 */

/** Station code as used in query params (e.g. "DHA") — normalized uppercase. */
export const stationCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, 'This field is required')
  .max(8, 'Station codes are at most 8 characters');

/** ISO date `YYYY-MM-DD` (API-1 §4). */
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD');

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

/** POST /auth/login (API-2). Strict: unknown fields rejected (API-1 §4). */
export const loginSchema = z.strictObject({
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
export const registerSchema = z.strictObject({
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

/** POST /auth/refresh (API-2) — opaque rotating refresh token in body. */
export const refreshSchema = z.strictObject({
  refreshToken: z
    .string()
    .trim()
    .min(1, 'Refresh token is required')
    .max(512, 'Refresh token is too long'),
});

export type RefreshInput = z.infer<typeof refreshSchema>;

/* ------------------------------------------------------------------ */
/* Pagination & list queries (API-1 §4)                                */
/* ------------------------------------------------------------------ */

/** Shared `limit`/`offset` pagination — defaults 20/0, max 100 (D8 offset). */
export const paginationSchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1, 'limit must be at least 1')
    .max(100, 'limit must be at most 100')
    .default(20),
  offset: z.coerce.number().int().min(0, 'offset must be at least 0').default(0),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

/** Mongo ObjectId string (path params for {stationId}/{trainId}/{userId}/…). */
export const objectIdSchema = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');

/** GET /stations — public `q` needs ≥2 chars (API-3). */
export const stationListQuerySchema = paginationSchema.extend({
  q: z.string().trim().min(2, 'Search needs at least 2 characters').optional(),
});

export type StationListQuery = z.infer<typeof stationListQuerySchema>;

/** GET /admin/stations — admin `q` carries no min length (openapi). */
export const adminStationListQuerySchema = paginationSchema.extend({
  q: z.string().optional(),
});

export type AdminStationListQuery = z.infer<typeof adminStationListQuerySchema>;

/** GET /trains — optional number/name filter (API-3). */
export const trainListQuerySchema = paginationSchema.extend({
  q: z.string().trim().min(1, 'Search term cannot be empty').optional(),
});

export type TrainListQuery = z.infer<typeof trainListQuerySchema>;

/** GET /admin/users — optional role filter (API-7 §7.3). */
export const adminUserListQuerySchema = paginationSchema.extend({
  role: z.enum(USER_ROLES).optional(),
});

export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>;

/** GET /admin/schedules — optional train/date filters (API-7 §7.4). */
export const adminScheduleListQuerySchema = paginationSchema.extend({
  trainId: objectIdSchema.optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
});

export type AdminScheduleListQuery = z.infer<typeof adminScheduleListQuerySchema>;

/** GET /trains/{trainId}/schedules — optional date window (API-3). */
export const trainSchedulesQuerySchema = z.object({
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
});

export type TrainSchedulesQuery = z.infer<typeof trainSchedulesQuerySchema>;

/* ------------------------------------------------------------------ */
/* Admin catalog CRUD (API-7 §7.1–7.4) — bodies are strict: unknown    */
/* fields are rejected to catch client bugs (API-1 §4).               */
/* ------------------------------------------------------------------ */

/** POST /admin/stations. */
export const stationCreateSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Station code is required')
    .max(8, 'Station codes are at most 8 characters'),
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  city: z
    .string()
    .trim()
    .min(1, 'City is required')
    .max(100, 'City must be at most 100 characters'),
});

export type StationCreateInput = z.infer<typeof stationCreateSchema>;

/** PATCH /admin/stations — partial, at least one field (API-7 §7.1). */
export const stationUpdateSchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters')
      .optional(),
    city: z
      .string()
      .trim()
      .min(1, 'City is required')
      .max(100, 'City must be at most 100 characters')
      .optional(),
  })
  .refine((value) => value.name !== undefined || value.city !== undefined, {
    message: 'Provide at least one field to update',
  });

export type StationUpdateInput = z.infer<typeof stationUpdateSchema>;

/** One coach of a train seat map (CreateTrainRequest, openapi). */
const trainCoachSchema = z.strictObject({
  coachCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Coach code is required')
    .max(8, 'Coach codes are at most 8 characters'),
  class: z
    .string()
    .trim()
    .min(1, 'Class cannot be empty')
    .max(50, 'Class must be at most 50 characters')
    .optional(),
  seats: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'Seat code is required')
        .max(16, 'Seat codes are at most 16 characters'),
    )
    .min(1, 'Each coach needs at least one seat'),
});

/**
 * POST/PATCH /admin/trains body (FR-029 — trains own their seat maps).
 * Enforces the API-7 validation rules: ≥1 coach, unique coach codes,
 * unique seat codes within each coach.
 */
export const trainCreateSchema = z
  .strictObject({
    number: z
      .string()
      .trim()
      .min(1, 'Train number is required')
      .max(16, 'Train numbers are at most 16 characters'),
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    trainType: z
      .string()
      .trim()
      .min(1, 'Train type cannot be empty')
      .max(50, 'Train type must be at most 50 characters')
      .optional(),
    coaches: z.array(trainCoachSchema).min(1, 'A train needs at least one coach'),
  })
  .superRefine((value, ctx) => {
    const coachCodes = new Set<string>();
    value.coaches.forEach((coach, index) => {
      if (coachCodes.has(coach.coachCode)) {
        ctx.addIssue({
          code: 'custom',
          path: ['coaches', index, 'coachCode'],
          message: `Duplicate coach code ${coach.coachCode}`,
        });
      }
      coachCodes.add(coach.coachCode);

      const seats = new Set<string>();
      coach.seats.forEach((seat, seatIndex) => {
        if (seats.has(seat)) {
          ctx.addIssue({
            code: 'custom',
            path: ['coaches', index, 'seats', seatIndex],
            message: `Duplicate seat ${seat} in coach ${coach.coachCode}`,
          });
        }
        seats.add(seat);
      });
    });
  });

export type TrainCreateInput = z.infer<typeof trainCreateSchema>;

/** One stop of a schedule route (ScheduleStop, openapi). */
export const scheduleStopSchema = z.strictObject({
  stationCode: stationCodeSchema,
  // `null` is allowed by the wire contract and normalized to "no arrival".
  arrivalTime: z
    .string()
    .regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, 'Use 24h HH:MM format')
    .nullish()
    .transform((value) => value ?? undefined),
  departureTime: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, 'Use 24h HH:MM format'),
  // Absent dayOffset means "same day as the previous stop" (EC-008 default).
  dayOffset: z.coerce.number().int().min(0, 'Day offset cannot be negative').default(0),
});

export type ScheduleStopInput = z.infer<typeof scheduleStopSchema>;

/** POST/PATCH /admin/schedules body (FR-030). Refinements implement the
 * API-7 §7.4 validation: ordered stops, valid dates, unique days/stations.
 * Station *existence* is a service check (needs the DB) → 400 in service.
 */
export const scheduleCreateSchema = z
  .strictObject({
    trainId: objectIdSchema,
    days: z.array(z.enum(DAYS_OF_WEEK)).min(1, 'Choose at least one operating day'),
    stops: z.array(scheduleStopSchema).min(2, 'A route needs at least two stops'),
    activeFrom: isoDateSchema,
    activeTo: isoDateSchema,
  })
  .superRefine((value, ctx) => {
    if (value.activeFrom >= value.activeTo) {
      ctx.addIssue({
        code: 'custom',
        path: ['activeTo'],
        message: 'activeTo must be after activeFrom',
      });
    }

    const days = new Set<string>();
    value.days.forEach((day, index) => {
      if (days.has(day)) {
        ctx.addIssue({ code: 'custom', path: ['days', index], message: `Duplicate day ${day}` });
      }
      days.add(day);
    });

    const stations = new Set<string>();
    let previousDayOffset = -1;
    value.stops.forEach((stop, index) => {
      if (stations.has(stop.stationCode)) {
        ctx.addIssue({
          code: 'custom',
          path: ['stops', index, 'stationCode'],
          message: `Station ${stop.stationCode} appears twice in this route`,
        });
      }
      stations.add(stop.stationCode);

      if (stop.dayOffset < previousDayOffset) {
        ctx.addIssue({
          code: 'custom',
          path: ['stops', index, 'dayOffset'],
          message: 'Stops must be in order — day offsets cannot go backwards',
        });
      }
      previousDayOffset = stop.dayOffset;
    });
  });

export type ScheduleCreateInput = z.infer<typeof scheduleCreateSchema>;

/** PATCH /admin/users/{userId} — at least one field (API-7 §7.3). */
export const adminUserUpdateSchema = z
  .strictObject({
    role: z.enum(USER_ROLES).optional(),
    status: z.enum(USER_STATUSES).optional(),
  })
  .refine((value) => value.role !== undefined || value.status !== undefined, {
    message: 'Provide role or status to update',
  });

export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>;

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
