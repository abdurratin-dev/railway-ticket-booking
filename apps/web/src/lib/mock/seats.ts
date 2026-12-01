import type {
  Availability,
  AvailabilityCoach,
  AvailabilitySeat,
  SeatRef,
  SeatStatus,
} from '@railway/contracts';
import { MOCK_CONFIG } from './config';

/**
 * Deterministic seat availability — same train+date always yields the same
 * map (no Math.random), so navigation back and forth never flickers.
 * Availability is advisory (API-3): the booking call re-checks atomically.
 */

/** FNV-1a — tiny stable hash for status distribution. */
function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function seatKey(trainId: string, date: string, coachCode: string, seat: string): string {
  return `${trainId}|${date}|${coachCode}|${seat}`;
}

/**
 * Demo scenario for AC-008 (race lost): seat B-7 *looks* available but the
 * first booking attempt claims it and fails with SEAT_UNAVAILABLE — the UI
 * must revert the seat and show "just taken" copy (UX-7 §7.3).
 */
export const RACE_LOST_SEAT: SeatRef = { coachCode: 'B', seat: '7' };

/** Seats claimed during the session (race-lost demo + post-failure state). */
const claimedSeats = new Set<string>();

export function isSeatClaimed(
  trainId: string,
  date: string,
  coachCode: string,
  seat: string,
): boolean {
  return claimedSeats.has(seatKey(trainId, date, coachCode, seat));
}

export function claimSeat(trainId: string, date: string, coachCode: string, seat: string): void {
  claimedSeats.add(seatKey(trainId, date, coachCode, seat));
}

/** Test hook — clears session claims between test cases. */
export function resetClaimedSeats(): void {
  claimedSeats.clear();
}

/** Distribution: 55% free · 25% booked · 12% held · 8% out of service (BR-003). */
export function seatStatus(
  trainId: string,
  date: string,
  coachCode: string,
  seat: string,
): SeatStatus {
  if (isSeatClaimed(trainId, date, coachCode, seat)) return 'booked';
  const pct = fnv1a(seatKey(trainId, date, coachCode, seat)) % 100;
  if (pct < 55) return 'available';
  if (pct < 80) return 'booked';
  if (pct < 92) return 'held';
  return 'out_of_service';
}

function seatNumbers(seatCount: number): string[] {
  return Array.from({ length: seatCount }, (_, i) => String(i + 1));
}

/**
 * Build the Availability payload for a train/date. `coaches` comes from the
 * catalog; statuses from `seatStatus`, with a floor so every coach always has
 * at least three selectable seats (keeps the demo usable).
 */
export function buildAvailability(
  trainId: string,
  date: string,
  origin: string,
  destination: string,
  coaches: ReadonlyArray<{ coachCode: string; seatCount: number }>,
): Availability {
  const built: AvailabilityCoach[] = coaches.map((coach) => {
    const seats: AvailabilitySeat[] = seatNumbers(coach.seatCount).map((seat) => ({
      seat,
      status: seatStatus(trainId, date, coach.coachCode, seat),
    }));

    const free = seats.filter((s) => s.status === 'available');
    if (free.length < 3) {
      for (const target of seats) {
        if (free.length >= 3) break;
        if (target.status !== 'available') {
          target.status = 'available';
          free.push(target);
        }
      }
    }

    return { coachCode: coach.coachCode, seats };
  });

  return {
    trainId,
    date,
    origin,
    destination,
    holdExpiresInMinutes: MOCK_CONFIG.holdMinutes,
    coaches: built,
  };
}

/** Total selectable seats across the train (search card availability). */
export function countAvailableSeats(
  trainId: string,
  date: string,
  seatCounts: ReadonlyArray<{ coachCode: string; seatCount: number }>,
): number {
  let total = 0;
  for (const coach of seatCounts) {
    for (const seat of seatNumbers(coach.seatCount)) {
      if (seatStatus(trainId, date, coach.coachCode, seat) === 'available') total++;
    }
  }
  return total;
}
