import { ERROR_CODES } from '@railway/contracts';

/**
 * Friendly copy per error code — UX-7 §7.2: every error says *what happened*
 * + *what to do*; never expose raw codes, stack traces, or HTTP jargon
 * (AGENTS.md §5, NFR-018).
 */
const COPY: Record<string, string> = {
  [ERROR_CODES.VALIDATION_ERROR]:
    'Some details are missing or invalid — check the highlighted fields.',
  [ERROR_CODES.INVALID_CREDENTIALS]: 'Email or password is incorrect.',
  [ERROR_CODES.DUPLICATE_EMAIL]:
    'An account with this email already exists. Try signing in instead.',
  [ERROR_CODES.NOT_FOUND]: 'We could not find what you were looking for.',
  [ERROR_CODES.BOOKING_NOT_FOUND]: 'This booking does not exist. Check the PNR and try again.',
  [ERROR_CODES.SEAT_UNAVAILABLE]: 'That seat was just taken. Pick another seat.',
  [ERROR_CODES.ILLEGAL_TRANSITION]:
    'That action is not possible for this booking’s current status.',
  [ERROR_CODES.CANCELLATION_WINDOW]: 'Cancellation is closed for this booking.',
  [ERROR_CODES.TICKET_NOT_AVAILABLE]:
    'The ticket is not ready yet — the booking must be confirmed first.',
  [ERROR_CODES.GATEWAY_NOT_CONFIGURED]: 'Online payment is not configured in this demo.',
  [ERROR_CODES.GATEWAY_ERROR]: 'The payment provider could not be reached. Please try again.',
  [ERROR_CODES.RATE_LIMITED]: 'Too many attempts — wait a moment and try again.',
  [ERROR_CODES.SERVICE_UNAVAILABLE]: 'Cannot reach the server. Check your connection and retry.',
  [ERROR_CODES.INTERNAL_ERROR]: 'Something went wrong. Please try again.',
};

/** Map an error code to user-facing copy; generic fallback (UX-7 §7.2). */
export function errorCopy(code: string | undefined): string {
  if (code === undefined) return 'Something went wrong. Please try again.';
  return COPY[code] ?? 'Something went wrong. Please try again.';
}
