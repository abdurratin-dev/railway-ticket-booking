import type { BookingSummary } from '@railway/contracts';
import { todayISO } from '@/lib/format';
import { delay, listAllBookings } from './api';
import { TRAINS, routesForTrain } from './data';
import { countAvailableSeats } from './seats';

/**
 * Mock admin metrics for the overview dashboard.
 * ⏳ Q-19 — metric set undecided; these four are placeholders from UX-4 §4.2.
 */

export interface AdminStats {
  bookingsToday: number;
  revenueToday: number;
  cancellationsToday: number;
  occupancyPercent: number;
  recent: BookingSummary[];
}

export async function getAdminStats(): Promise<AdminStats> {
  await delay();
  const all = await listAllBookings();
  const today = todayISO();

  const bookingsToday = all.filter((b) => b.createdAt.startsWith(today)).length;
  const revenueToday = all
    .filter((b) => b.status === 'confirmed' && b.createdAt.startsWith(today))
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const cancellationsToday = all.filter(
    (b) => b.status === 'cancelled' && b.createdAt.startsWith(today),
  ).length;

  // Occupancy proxy: seat usage across today's running trains (mock scale).
  let totalSeats = 0;
  let takenSeats = 0;
  for (const train of TRAINS.slice(0, 6)) {
    if (routesForTrain(train.id).length === 0) continue;
    const available = countAvailableSeats(train.id, today, train.coaches);
    const capacity = train.coaches.reduce((sum, c) => sum + c.seatCount, 0);
    totalSeats += capacity;
    takenSeats += capacity - available;
  }
  const occupancyPercent = totalSeats === 0 ? 0 : Math.round((takenSeats / totalSeats) * 100);

  return {
    bookingsToday,
    revenueToday,
    cancellationsToday,
    occupancyPercent,
    recent: all.slice(0, 8),
  };
}
