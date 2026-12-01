import { useMemo } from 'react';
import type { Passenger, SeatRef, SearchResult } from '@railway/contracts';
import { createStore, useStore } from '@/lib/client-store';
import { MOCK_CONFIG } from '@/lib/mock/config';

/**
 * Booking flow state — seats → passengers → summary → ticket (US-004…US-008).
 * Persisted in sessionStorage so a refresh mid-flow does not lose selections;
 * cleared automatically when the flow ends (mock-only state, no backend).
 */

const STORAGE_KEY = 'railway.booking-flow.v1';

/** The trip being booked, captured from search results / train details. */
export interface FlowTrip {
  trip: SearchResult;
  origin: string;
  destination: string;
  date: string;
}

interface FlowState {
  flow: FlowTrip | null;
  seats: SeatRef[];
  passengers: Passenger[];
  pnr: string | null;
}

const EMPTY: FlowState = { flow: null, seats: [], passengers: [], pnr: null };

/** Never trust stored JSON — validate the shape before use (AGENTS.md §5). */
function parseStored(raw: string | null): FlowState {
  if (raw === null) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY;
    const candidate = parsed as Partial<FlowState>;
    const flow =
      typeof candidate.flow === 'object' && candidate.flow !== null
        ? (candidate.flow as FlowTrip)
        : null;
    return {
      flow,
      seats: Array.isArray(candidate.seats) ? (candidate.seats as SeatRef[]) : [],
      passengers: Array.isArray(candidate.passengers)
        ? (candidate.passengers as Passenger[])
        : [],
      pnr: typeof candidate.pnr === 'string' ? candidate.pnr : null,
    };
  } catch {
    return EMPTY;
  }
}

const flowStore = createStore<FlowState>({
  server: EMPTY,
  load: () => {
    try {
      return parseStored(window.sessionStorage.getItem(STORAGE_KEY));
    } catch {
      return EMPTY;
    }
  },
  save: (state) => {
    if (state.flow === null && state.pnr === null) window.sessionStorage.removeItem(STORAGE_KEY);
    else window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },
});

/** Max seats per booking. ⏳ Q-07 provisional (matches MOCK_CONFIG). */
const MAX_SEATS = MOCK_CONFIG.maxSeatsPerBooking;

/* Actions — pure decisions computed from current state, then committed. */

/** Structural equality for the passenger list (order matters: seat order). */
export function passengersEqual(
  a: ReadonlyArray<Passenger>,
  b: ReadonlyArray<Passenger>,
): boolean {
  return (
    a.length === b.length &&
    a.every(
      (passenger, index) =>
        passenger.name === b[index]?.name &&
        passenger.coachCode === b[index]?.coachCode &&
        passenger.seat === b[index]?.seat,
    )
  );
}

export function startFlow(flow: FlowTrip): void {
  flowStore.set({ flow, seats: [], passengers: [], pnr: null });
}

export function setSeats(seats: SeatRef[]): void {
  flowStore.set({ ...flowStore.get(), seats });
}

export function toggleSeat(seat: SeatRef): { ok: boolean; reason?: 'limit' } {
  const current = flowStore.get();
  const key = (s: SeatRef) => `${s.coachCode}-${s.seat}`;
  if (current.seats.some((s) => key(s) === key(seat))) {
    // Order changed → a previously created pending booking no longer matches.
    flowStore.set({
      ...current,
      seats: current.seats.filter((s) => key(s) !== key(seat)),
      pnr: null,
    });
    return { ok: true };
  }
  if (current.seats.length >= MAX_SEATS) return { ok: false, reason: 'limit' };
  flowStore.set({ ...current, seats: [...current.seats, seat], pnr: null });
  return { ok: true };
}

export function setPassengers(passengers: Passenger[]): void {
  const current = flowStore.get();
  // Editing the order invalidates a pending booking (the wire "Continue →
  // POST /bookings" would otherwise reuse a stale PNR).
  const pnr = passengersEqual(current.passengers, passengers) ? current.pnr : null;
  flowStore.set({ ...current, passengers, pnr });
}

/** Record the confirmed PNR; the flow is kept for the confirmation page. */
export function completeFlow(pnr: string): void {
  flowStore.set({ ...flowStore.get(), pnr });
}

export function resetFlow(): void {
  flowStore.set(EMPTY);
}

/** Test hook — clears flow state between test cases. */
export function resetBookingFlow(): void {
  flowStore.set(EMPTY);
}

export interface BookingFlowValue extends FlowState {
  maxSeats: number;
  startFlow: (flow: FlowTrip) => void;
  setSeats: (seats: SeatRef[]) => void;
  toggleSeat: (seat: SeatRef) => { ok: boolean; reason?: 'limit' };
  setPassengers: (passengers: Passenger[]) => void;
  completeFlow: (pnr: string) => void;
  resetFlow: () => void;
}

export function useBookingFlow(): BookingFlowValue {
  const state = useStore(flowStore);
  return useMemo<BookingFlowValue>(
    () => ({
      ...state,
      maxSeats: MAX_SEATS,
      startFlow,
      setSeats,
      toggleSeat,
      setPassengers,
      completeFlow,
      resetFlow,
    }),
    [state],
  );
}
