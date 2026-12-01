/**
 * Shared API contracts imported by both apps/web and apps/api.
 * Single source of truth for cross-cutting constants (AGENTS.md §4, B-3).
 */

/**
 * API path prefix. Provisional: `/api/v1` is the documented proposal
 * (docs/04-api) but decision D3 (`/api/v1` vs `/api`) is still open —
 * see AGENTS.md §11.
 */
export const API_PREFIX = '/api/v1';

/**
 * Canonical error codes (AGENTS.md §6, docs/04-api/01-api-conventions.md §6).
 * The server returns `{ error: { code, message, details? } }` where `code` is
 * one of these values; the client maps codes to user-facing copy.
 */
export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  NOT_OWNER: 'NOT_OWNER',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  ILLEGAL_TRANSITION: 'ILLEGAL_TRANSITION',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  // Resource-specific codes named in docs/04-api error tables:
  BOOKING_NOT_FOUND: 'BOOKING_NOT_FOUND',
  TRAIN_NOT_FOUND: 'TRAIN_NOT_FOUND',
  SCHEDULE_NOT_FOUND: 'SCHEDULE_NOT_FOUND',
  PAYMENT_NOT_FOUND: 'PAYMENT_NOT_FOUND',
  SEAT_UNAVAILABLE: 'SEAT_UNAVAILABLE',
  SEAT_LIMIT_EXCEEDED: 'SEAT_LIMIT_EXCEEDED',
  INVALID_ROUTE: 'INVALID_ROUTE',
  DUPLICATE_EMAIL: 'DUPLICATE_EMAIL',
  DUPLICATE_CODE: 'DUPLICATE_CODE',
  DUPLICATE_TRAIN_NUMBER: 'DUPLICATE_TRAIN_NUMBER',
  TRAIN_HAS_BOOKINGS: 'TRAIN_HAS_BOOKINGS',
  STATION_IN_USE: 'STATION_IN_USE',
  LAST_ADMIN: 'LAST_ADMIN',
  CANCELLATION_WINDOW: 'CANCELLATION_WINDOW',
  AMOUNT_MISMATCH: 'AMOUNT_MISMATCH',
  TICKET_NOT_AVAILABLE: 'TICKET_NOT_AVAILABLE',
  GATEWAY_ERROR: 'GATEWAY_ERROR',
  GATEWAY_NOT_CONFIGURED: 'GATEWAY_NOT_CONFIGURED',
  SEED_NOT_ALLOWED: 'SEED_NOT_ALLOWED',
  ALREADY_INSPECTED: 'ALREADY_INSPECTED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export * from './dto';
export * from './schemas';
