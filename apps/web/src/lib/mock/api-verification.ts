import type { VerificationResult } from '@railway/contracts';
import { ERROR_CODES } from '@railway/contracts';
import { addDaysISO, formatDate, todayISO } from '@/lib/format';
import { ApiError, delay, findStoredBooking } from './api';

/**
 * Mock staff verification (API-7 §7.9). Verdicts are always HTTP-200 for
 * well-formed input (AC-033); a *network failure* is a thrown ApiError so the
 * UI can distinguish "cannot reach server" from INVALID (UX-7, UX-5 §5.3).
 *
 * Demo PNR scenarios (shown in the page's mock-data hints):
 *   XR7K2M9Q  → VALID          (seeded confirmed booking)
 *   AB3P9L2X  → CANCELLED      (seeded cancelled booking)
 *   PNR7P3ND  → NOT_CONFIRMED   (seeded pending booking)
 *   M15CH123  → TRIP_MISMATCH   (valid ticket for a different trip — AC-032)
 *   OFFLINE01 → network error   (server unreachable demo, distinct from INVALID)
 *   anything else well-formed   → INVALID (AC-033)
 */

export async function verifyTicket(pnrInput: string): Promise<VerificationResult> {
  await delay();
  const pnr = pnrInput.trim().toUpperCase();
  const checkedAt = new Date().toISOString();

  if (pnr === 'OFFLINE01') {
    throw new ApiError(
      ERROR_CODES.SERVICE_UNAVAILABLE,
      'Cannot reach the server. Check connection and retry.',
      503,
    );
  }

  if (pnr === 'M15CH123') {
    // AC-032: valid ticket, but for another date/train than the one checked.
    const date = addDaysISO(todayISO(), 3);
    return {
      verdict: 'TRIP_MISMATCH',
      pnr,
      checkedAt,
      trip: { trainNumber: '1230', date, origin: 'DHA', destination: 'CTG' },
      passengers: [{ name: 'Md Rahman', coachCode: 'A', seat: '12' }],
      message: `Valid ticket, but for ${formatDate(date)} · Train 1230 — not this trip.`,
    };
  }

  const entry = findStoredBooking(pnr);
  if (!entry) {
    return {
      verdict: 'INVALID',
      pnr,
      checkedAt,
      trip: null,
      passengers: null,
      message: 'Ticket not found — check the code.',
    };
  }

  const b = entry.booking;
  const trip = {
    trainNumber: b.train.number,
    date: b.journey.date,
    origin: b.journey.origin,
    destination: b.journey.destination,
  };

  switch (b.status) {
    case 'confirmed':
      return {
        verdict: 'VALID',
        pnr: b.pnr,
        checkedAt,
        trip,
        passengers: b.passengers,
        message: 'Ticket confirmed for this trip.',
      };
    case 'cancelled':
      return {
        verdict: 'CANCELLED',
        pnr: b.pnr,
        checkedAt,
        trip,
        passengers: b.passengers,
        message: 'This booking was cancelled. Do not accept.',
      };
    case 'pending':
    case 'confirming':
      return {
        verdict: 'NOT_CONFIRMED',
        pnr: b.pnr,
        checkedAt,
        trip,
        passengers: b.passengers,
        message: 'Payment not completed (pending).',
      };
    default:
      // expired / failed holds are not travel-confirmed tickets.
      return {
        verdict: 'NOT_CONFIRMED',
        pnr: b.pnr,
        checkedAt,
        trip,
        passengers: b.passengers,
        message: 'This booking is not confirmed — do not accept.',
      };
  }
}
