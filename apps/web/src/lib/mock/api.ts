import type {
  Availability,
  Booking,
  BookingSummary,
  CancellationEstimate,
  DayOfWeek,
  Fare,
  Paginated,
  Schedule,
  SearchResult,
  SeatRef,
  Station,
  Ticket,
  TrainSummary,
} from '@railway/contracts';
import { ERROR_CODES } from '@railway/contracts';
import { isPastDate } from '@/lib/format';
import { MOCK_CONFIG, getMockLatency } from './config';
import {
  ROUTES,
  STATIONS,
  buildSeedBookings,
  findTrain,
  routesForTrain,
  type RouteTemplate,
} from './data';
import { estimateFare } from './fare';
import {
  RACE_LOST_SEAT,
  buildAvailability,
  claimSeat,
  countAvailableSeats,
  seatStatus,
} from './seats';

/**
 * Mock API — async functions with realistic latency that mirror
 * docs/04-api semantics (status codes → ApiError.code). This is UI mock
 * data only: no network, no Next.js route handlers, no backend behavior
 * (the Express API arrives in a later phase).
 */

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export function delay(ms: number = getMockLatency()): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ------------------------------------------------------------------ */
/* Store (session-lived bookings)                                      */
/* ------------------------------------------------------------------ */

interface StoredBooking {
  booking: Booking;
  ownerId: string;
}

let store: StoredBooking[] | null = null;

function bookings(): StoredBooking[] {
  store ??= buildSeedBookings().map((booking) => ({
    booking,
    ownerId: 'usr_customer',
  }));
  return store;
}

/** Demo customer's account id (seeded bookings + guest-created bookings). */
export const DEMO_CUSTOMER_ID = 'usr_customer';

export function findStoredBooking(pnr: string): StoredBooking | undefined {
  return bookings().find((entry) => entry.booking.pnr === pnr.toUpperCase());
}

/** Test hook — restore the seed state between test cases. */
export function resetMockStore(): void {
  store = null;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function weekdayOf(date: string): DayOfWeek {
  const days: DayOfWeek[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const d = new Date(`${date}T12:00:00`);
  return days[d.getDay()] ?? 'MON';
}

function routeRunsOn(route: RouteTemplate, date: string): boolean {
  return (
    route.days.includes(weekdayOf(date)) && date >= route.activeFrom && date <= route.activeTo
  );
}

/** Locate origin→destination within a route; null when not served. */
function segmentOf(
  route: RouteTemplate,
  origin: string,
  destination: string,
): { from: number; to: number } | null {
  const from = route.stops.findIndex((s) => s.code === origin);
  const to = route.stops.findIndex((s) => s.code === destination);
  if (from === -1 || to === -1 || from >= to) return null;
  return { from, to };
}

function buildSearchResult(
  route: RouteTemplate,
  train: TrainSummary,
  origin: string,
  destination: string,
  date: string,
): SearchResult {
  const segment = segmentOf(route, origin, destination);
  if (segment) {
    const from = route.stops[segment.from];
    const to = route.stops[segment.to];
    if (from && to) {
      const departureMinutes = from.dayOffset * 1440 + toMinutes(from.dep);
      const arrivalMinutes = to.dayOffset * 1440 + toMinutes(to.arr ?? to.dep);
      const durationMinutes = Math.max(0, arrivalMinutes - departureMinutes);
      const seatsAvailable = countAvailableSeats(train.id, date, train.coaches);

      // Per-class availability (fareFrom omitted until ⏳ Q-13).
      const classes = train.coaches.reduce<Array<{ class: string; seatsAvailable: number }>>(
        (acc, coach) => {
          const cls = coach.class ?? 'Sleeper';
          const existing = acc.find((c) => c.class === cls);
          const available = countCoachAvailable(train.id, date, coach.coachCode, coach.seatCount);
          if (existing) existing.seatsAvailable += available;
          else acc.push({ class: cls, seatsAvailable: available });
          return acc;
        },
        [],
      );

      return {
        scheduleId: route.scheduleId,
        trainId: train.id,
        trainNumber: train.number,
        trainName: train.name,
        departureTime: from.dep,
        arrivalTime: to.arr ?? to.dep,
        dayOffset: to.dayOffset,
        durationMinutes,
        stopsTouched: Math.max(0, segment.to - segment.from - 1),
        seatsAvailable,
        classes,
      };
    }
  }
  throw new ApiError(ERROR_CODES.INVALID_ROUTE, 'This train does not serve that route.', 422);
}

function countCoachAvailable(
  trainId: string,
  date: string,
  coachCode: string,
  seatCount: number,
): number {
  let total = 0;
  for (let i = 1; i <= seatCount; i++) {
    if (seatStatus(trainId, date, coachCode, String(i)) === 'available') total++;
  }
  return total;
}

function generatePnr(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let pnr = '';
    for (let i = 0; i < 8; i++) {
      pnr += alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'X';
    }
    if (!findStoredBooking(pnr)) return pnr;
  }
  return `PNR${Date.now().toString(36).toUpperCase()}`.slice(0, 12);
}

function toSummary(entry: StoredBooking): BookingSummary {
  const b = entry.booking;
  return {
    pnr: b.pnr,
    status: b.status,
    trainNumber: b.train.number,
    date: b.journey.date,
    origin: b.journey.origin,
    destination: b.journey.destination,
    seatCount: b.seats.length,
    totalAmount: b.fare.amount,
    currency: b.fare.currency,
    createdAt: b.createdAt,
  };
}

function requireBooking(pnr: string): StoredBooking {
  const entry = findStoredBooking(pnr);
  if (!entry) {
    throw new ApiError(ERROR_CODES.BOOKING_NOT_FOUND, 'Booking not found.', 404);
  }
  return entry;
}

/* ------------------------------------------------------------------ */
/* Catalog & search                                                    */
/* ------------------------------------------------------------------ */

export async function listStations(q?: string): Promise<Station[]> {
  await delay();
  const query = q?.trim().toLowerCase() ?? '';
  if (query.length === 0) return STATIONS;
  return STATIONS.filter(
    (s) =>
      s.name.toLowerCase().includes(query) ||
      s.code.toLowerCase().includes(query) ||
      s.city.toLowerCase().includes(query),
  );
}

export interface SearchParams {
  origin: string;
  destination: string;
  date: string;
  sort?: 'departure_asc' | 'departure_desc' | 'duration_asc';
  limit?: number;
  offset?: number;
}

/** GET /search — empty route is a 200 with no items (AC-002), never a 404. */
export async function searchTrains(params: SearchParams): Promise<Paginated<SearchResult>> {
  await delay();
  const { origin, destination, date } = params;

  if (origin === '' || destination === '') {
    throw new ApiError(ERROR_CODES.VALIDATION_ERROR, 'Origin and destination are required.');
  }
  if (origin === destination) {
    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      'Origin and destination must be different.',
    );
  }
  if (isPastDate(date)) {
    // AC-003 — normally rejected client-side before any request.
    throw new ApiError(ERROR_CODES.VALIDATION_ERROR, 'Choose today or a future date.');
  }

  const items: SearchResult[] = [];
  for (const route of ROUTES) {
    if (!routeRunsOn(route, date)) continue;
    if (segmentOf(route, origin, destination) === null) continue;
    const train = findTrain(route.trainId);
    if (!train) continue;
    items.push(buildSearchResult(route, train, origin, destination, date));
  }

  const sort = params.sort ?? 'departure_asc';
  items.sort((a, b) => {
    if (sort === 'duration_asc') return a.durationMinutes - b.durationMinutes;
    const cmp = toMinutes(a.departureTime) - toMinutes(b.departureTime);
    return sort === 'departure_desc' ? -cmp : cmp;
  });

  const limit = params.limit ?? 20;
  const offset = params.offset ?? 0;
  return {
    items: items.slice(offset, offset + limit),
    meta: { total: items.length, limit, offset },
  };
}

export async function getTrain(trainId: string): Promise<TrainSummary> {
  await delay();
  const train = findTrain(trainId);
  if (!train) throw new ApiError(ERROR_CODES.TRAIN_NOT_FOUND, 'Train not found.', 404);
  return train;
}

/** Full route schedule for the train-details page (US-003). */
export async function getSchedule(trainId: string): Promise<Schedule> {
  await delay();
  const route = routesForTrain(trainId)[0];
  const train = findTrain(trainId);
  if (!route || !train) {
    throw new ApiError(ERROR_CODES.SCHEDULE_NOT_FOUND, 'Schedule not found.', 404);
  }
  return {
    id: route.scheduleId,
    trainId: route.trainId,
    days: route.days,
    stops: route.stops.map((stop) => ({
      stationCode: stop.code,
      ...(stop.arr !== undefined ? { arrivalTime: stop.arr } : {}),
      departureTime: stop.dep,
      dayOffset: stop.dayOffset,
    })),
    activeFrom: route.activeFrom,
    activeTo: route.activeTo,
  };
}

/** Rebuild the SearchResult for a train on a route (details-page CTA). */
export async function getSearchResult(
  trainId: string,
  origin: string,
  destination: string,
  date: string,
): Promise<SearchResult> {
  await delay();
  const train = findTrain(trainId);
  if (!train) throw new ApiError(ERROR_CODES.TRAIN_NOT_FOUND, 'Train not found.', 404);
  const route = routesForTrain(trainId).find(
    (r) => segmentOf(r, origin, destination) !== null,
  );
  if (!route) {
    throw new ApiError(ERROR_CODES.INVALID_ROUTE, 'This train does not serve that route.', 422);
  }
  return buildSearchResult(route, train, origin, destination, date);
}

/* ------------------------------------------------------------------ */
/* Availability                                                        */
/* ------------------------------------------------------------------ */

export async function getAvailability(params: {
  trainId: string;
  date: string;
  origin: string;
  destination: string;
}): Promise<Availability> {
  await delay();
  const train = findTrain(params.trainId);
  if (!train) throw new ApiError(ERROR_CODES.TRAIN_NOT_FOUND, 'Train not found.', 404);

  const route = routesForTrain(params.trainId).find(
    (r) => routeRunsOn(r, params.date) && segmentOf(r, params.origin, params.destination) !== null,
  );
  if (!route) {
    throw new ApiError(ERROR_CODES.SCHEDULE_NOT_FOUND, 'No train on this route for that date.', 404);
  }

  return buildAvailability(
    params.trainId,
    params.date,
    params.origin,
    params.destination,
    train.coaches,
  );
}

/* ------------------------------------------------------------------ */
/* Booking lifecycle (POST /bookings → pay → ticket → cancel)          */
/* ------------------------------------------------------------------ */

export interface CreateBookingInput {
  trip: SearchResult;
  origin: string;
  destination: string;
  date: string;
  seats: SeatRef[];
  passengers: Array<{ name: string }>;
  ownerId?: string;
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  await delay();
  const { trip, seats, passengers } = input;

  if (seats.length === 0) {
    throw new ApiError(ERROR_CODES.VALIDATION_ERROR, 'Select at least one seat.');
  }
  if (seats.length > MOCK_CONFIG.maxSeatsPerBooking) {
    throw new ApiError(
      ERROR_CODES.SEAT_LIMIT_EXCEEDED,
      `You can select up to ${MOCK_CONFIG.maxSeatsPerBooking} seats per booking.`,
      400,
    );
  }
  const keys = seats.map((s) => `${s.coachCode}-${s.seat}`);
  if (new Set(keys).size !== keys.length) {
    throw new ApiError(ERROR_CODES.VALIDATION_ERROR, 'Each seat may be selected only once.');
  }
  if (passengers.length !== seats.length) {
    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      'Each seat needs one passenger name.',
    );
  }

  // Atomic re-check (BR-006/AC-008): the race-lost seat fails its first claim.
  for (const seat of seats) {
    const isRaceSeat =
      seat.coachCode === RACE_LOST_SEAT.coachCode && seat.seat === RACE_LOST_SEAT.seat;
    if (isRaceSeat) {
      const key = `${trip.trainId}|${input.date}|${seat.coachCode}|${seat.seat}`;
      if (!raceSeatClaimed.has(key)) {
        raceSeatClaimed.add(key);
        claimSeat(trip.trainId, input.date, seat.coachCode, seat.seat);
        throw new ApiError(
          ERROR_CODES.SEAT_UNAVAILABLE,
          `Seat ${seat.coachCode}-${seat.seat} was just taken. Pick another seat.`,
          409,
        );
      }
    }
  }

  const now = new Date();
  const fare: Fare = estimateFare(trip.trainId, seats);
  const booking: Booking = {
    pnr: generatePnr(),
    status: 'pending',
    train: { id: trip.trainId, number: trip.trainNumber, name: trip.trainName },
    journey: {
      origin: input.origin,
      destination: input.destination,
      date: input.date,
      departureTime: trip.departureTime,
      arrivalTime: trip.arrivalTime,
      dayOffset: trip.dayOffset,
    },
    seats,
    passengers: passengers.map((p, i) => ({
      name: p.name,
      coachCode: seats[i]?.coachCode ?? '',
      seat: seats[i]?.seat ?? '',
    })),
    fare,
    payment: null,
    holdExpiresAt: new Date(now.getTime() + MOCK_CONFIG.holdMinutes * 60_000).toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    cancellation: null,
  };

  bookings().push({ booking, ownerId: input.ownerId ?? DEMO_CUSTOMER_ID });
  return booking;
}

/** Tracks the one-shot race-seat claim across the session. */
const raceSeatClaimed = new Set<string>();

/** Test hook — clears the race-seat claim between test cases. */
export function resetRaceSeat(): void {
  raceSeatClaimed.clear();
}

export async function payBooking(pnr: string, method: string): Promise<Booking> {
  await delay();
  if (method !== 'simulated_cash') {
    throw new ApiError(
      ERROR_CODES.GATEWAY_NOT_CONFIGURED,
      'Online payment is not configured in this demo.',
      503,
    );
  }
  const entry = requireBooking(pnr);
  const b = entry.booking;

  // Idempotent confirm (EC-020): a repeat pay returns the current state.
  if (b.status === 'confirmed' && b.payment?.status === 'paid') return b;
  if (b.status !== 'pending' && b.status !== 'confirming') {
    throw new ApiError(
      ERROR_CODES.ILLEGAL_TRANSITION,
      `A ${b.status} booking cannot be paid.`,
      409,
    );
  }

  const now = new Date().toISOString();
  b.status = 'confirmed';
  b.payment = {
    method: 'simulated_cash',
    status: 'paid',
    amount: b.fare.amount,
    currency: b.fare.currency,
  };
  b.holdExpiresAt = null;
  b.updatedAt = now;
  return b;
}

export async function getBooking(pnr: string): Promise<Booking> {
  await delay();
  return requireBooking(pnr).booking;
}

export async function getTicket(pnr: string): Promise<Ticket> {
  await delay();
  const b = requireBooking(pnr).booking;
  if (b.status !== 'confirmed') {
    throw new ApiError(
      ERROR_CODES.TICKET_NOT_AVAILABLE,
      'The ticket is not ready yet — the booking must be confirmed first.',
      409,
    );
  }
  return {
    pnr: b.pnr,
    status: b.status,
    train: { number: b.train.number, name: b.train.name },
    journey: b.journey,
    passengers: b.passengers,
    fare: b.fare,
    // Payload format ⏳ Q-14 (opaque/signed, no PII — BR-021).
    qr: { payload: `RAILBOOK:${b.pnr}`, format: 'text' },
    issuedAt: b.updatedAt,
  };
}

export async function listOwnBookings(ownerId: string): Promise<BookingSummary[]> {
  await delay();
  return bookings()
    .filter((entry) => entry.ownerId === ownerId)
    .map(toSummary)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllBookings(): Promise<BookingSummary[]> {
  await delay();
  return bookings().map(toSummary).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ------------------------------------------------------------------ */
/* Cancellation                                                        */
/* ------------------------------------------------------------------ */

export async function estimateCancellation(pnr: string): Promise<CancellationEstimate> {
  await delay();
  const b = requireBooking(pnr).booking;

  if (b.status !== 'confirmed') {
    return {
      allowed: false,
      cutoffAt: null,
      fee: null,
      refundAmount: null,
      reason: 'Only confirmed bookings can be cancelled.',
    };
  }

  // ⏳ Q-17 (refund policy) — illustrative cutoff/fee until decided.
  const departure = new Date(`${b.journey.date}T${b.journey.departureTime}:00`);
  const cutoff = new Date(
    departure.getTime() - MOCK_CONFIG.cancellationCutoffHours * 3_600_000,
  );
  if (Date.now() > cutoff.getTime()) {
    return {
      allowed: false,
      cutoffAt: cutoff.toISOString(),
      fee: null,
      refundAmount: null,
      reason: `Cancellation closed: departure is within ${MOCK_CONFIG.cancellationCutoffHours} hours (policy pending Q-17).`,
    };
  }

  const fee = Math.round(b.fare.amount * MOCK_CONFIG.cancellationFeeRate);
  return {
    allowed: true,
    cutoffAt: cutoff.toISOString(),
    fee: { amount: fee, currency: b.fare.currency },
    refundAmount: { amount: b.fare.amount - fee, currency: b.fare.currency },
  };
}

export async function cancelBooking(
  pnr: string,
  reason?: string,
): Promise<{ booking: Booking; refund: { amount: number; currency: string; method: string; status: string } }> {
  const estimate = await estimateCancellation(pnr);
  if (!estimate.allowed) {
    throw new ApiError(
      ERROR_CODES.CANCELLATION_WINDOW,
      estimate.reason ?? 'Cancellation is not allowed for this booking.',
      422,
    );
  }

  const entry = requireBooking(pnr);
  const b = entry.booking;
  const now = new Date().toISOString();
  b.status = 'cancelled';
  b.cancellation = {
    cancelledAt: now,
    ...(reason !== undefined && reason !== '' ? { reason } : {}),
    refundAmount: estimate.refundAmount ?? { amount: 0, currency: b.fare.currency },
  };
  b.updatedAt = now;

  return {
    booking: b,
    refund: {
      amount: estimate.refundAmount?.amount ?? 0,
      currency: b.fare.currency,
      method: b.payment?.method ?? 'simulated_cash',
      status: 'refunded',
    },
  };
}


