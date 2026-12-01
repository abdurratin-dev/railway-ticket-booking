import type { Fare, SeatRef } from '@railway/contracts';
import { MOCK_CONFIG } from './config';
import { findTrain } from './data';

/**
 * Fare estimation for the UI fare summary (UX-2 "Fare summary").
 * ⏳ Q-13 (fare formula) unresolved — flat per-class amounts are
 * illustrative, matching the UX-3 wireframes. Server computes the
 * authoritative amount when the backend lands (BR-018).
 */

export function coachClass(trainId: string, coachCode: string): string {
  const train = findTrain(trainId);
  const coach = train?.coaches.find((c) => c.coachCode === coachCode);
  return coach?.class ?? 'Sleeper';
}

export function seatFare(trainId: string, seat: SeatRef): number {
  const travelClass = coachClass(trainId, seat.coachCode);
  return MOCK_CONFIG.baseFares[travelClass] ?? MOCK_CONFIG.baseFares['Sleeper'] ?? 0;
}

/** Total for the selected seats (same code path the mock "server" uses). */
export function estimateFare(trainId: string, seats: ReadonlyArray<SeatRef>): Fare {
  const amount = seats.reduce((sum, seat) => sum + seatFare(trainId, seat), 0);
  return { amount, currency: MOCK_CONFIG.currency };
}

/** Line items grouped by class — e.g. `2 × Sleeper @ ৳650`. */
export interface FareLineItem {
  label: string;
  quantity: number;
  unitAmount: number;
  total: number;
}

export function fareLineItems(trainId: string, seats: ReadonlyArray<SeatRef>): FareLineItem[] {
  const byClass = new Map<string, number>();
  for (const seat of seats) {
    const travelClass = coachClass(trainId, seat.coachCode);
    byClass.set(travelClass, (byClass.get(travelClass) ?? 0) + 1);
  }
  return Array.from(byClass.entries()).map(([travelClass, quantity]) => {
    const unitAmount = MOCK_CONFIG.baseFares[travelClass] ?? MOCK_CONFIG.baseFares['Sleeper'] ?? 0;
    return {
      label: travelClass.replace('_', ' '),
      quantity,
      unitAmount,
      total: unitAmount * quantity,
    };
  });
}
