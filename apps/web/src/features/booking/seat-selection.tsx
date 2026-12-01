'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Armchair, RefreshCw } from 'lucide-react';
import type { Availability, SeatRef } from '@railway/contracts';
import { BOOKING_STEPS } from './booking-steps';
import { FlowEmpty } from './flow-empty';
import { HoldCountdown } from './hold-countdown';
import { FareSummary } from './fare-summary';
import { SeatMap } from './seat-map';
import { Stepper } from '@/components/ui/stepper';
import { Alert, Card, Skeleton } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useBookingFlow } from '@/lib/booking-flow';
import { useToast } from '@/lib/providers/toast-provider';
import { ApiError, getAvailability } from '@/lib/mock/api';
import { coachClass, estimateFare } from '@/lib/mock/fare';
import { errorCopy } from '@/lib/error-copy';
import { formatDate, formatCurrency, formatTime } from '@/lib/format';

/**
 * Booking step 1/4 — seat selection (US-004/005, AC-006/007/010):
 * coach tabs, 44px seat buttons, legend, hold countdown, seat-limit toast.
 * Availability is advisory; the booking call re-checks atomically (API-3).
 */

type LoadState =
  | { phase: 'loading'; key: string }
  | { phase: 'error'; key: string; message: string }
  | { phase: 'ready'; key: string; seq: number; data: Availability };

export function SeatSelection() {
  const router = useRouter();
  const { flow, seats, maxSeats, toggleSeat } = useBookingFlow();
  const { toast } = useToast();

  const queryKey =
    flow === null ? '' : `${flow.trip.trainId}|${flow.date}|${flow.origin}|${flow.destination}`;
  const [raw, setRaw] = useState<LoadState>({ phase: 'loading', key: '' });

  // Stale-by-key derivation (no effect-side loading set — see search-results).
  const state: LoadState =
    raw.key === queryKey && queryKey !== ''
      ? raw
      : { phase: 'loading', key: queryKey };

  const load = useCallback(() => {
    if (flow === null) return;
    getAvailability({
      trainId: flow.trip.trainId,
      date: flow.date,
      origin: flow.origin,
      destination: flow.destination,
    }).then(
      (data) =>
        setRaw((prev) => ({
          phase: 'ready',
          key: queryKey,
          seq: prev.phase === 'ready' ? prev.seq + 1 : 1,
          data,
        })),
      (error: unknown) => {
        const message =
          error instanceof ApiError ? errorCopy(error.code) : 'Something went wrong. Please try again.';
        setRaw({ phase: 'error', key: queryKey, message });
      },
    );
  }, [flow, queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setRaw({ phase: 'loading', key: queryKey });
    load();
  };

  const handleToggle = (seat: SeatRef) => {
    const result = toggleSeat(seat);
    if (result.ok === false) {
      toast({
        variant: 'error',
        message: `You can select up to ${maxSeats} seats per booking.`,
      });
    }
  };

  const handleExpire = () => {
    toast({ variant: 'info', message: 'Your seat hold expired — availability refreshed.' });
    retry();
  };

  if (flow === null) {
    return (
      <FlowEmpty
        title="No trip selected"
        message="Choose a train from search results before picking seats."
      />
    );
  }

  const { trip, origin, destination, date } = flow;
  const noneSelected = seats.length === 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:pb-8">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back
      </button>

      <div className="mt-2">
        <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Select your seats</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {trip.trainNumber} {trip.trainName} · {formatDate(date)}
        </p>
      </div>

      <Stepper steps={BOOKING_STEPS} currentId="seats" className="mt-5" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Seat map */}
        <div>
          {state.phase === 'loading' && (
            <Card aria-busy="true" aria-label="Loading seat availability">
              <Skeleton className="h-10 w-64" />
              <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-8">
                {Array.from({ length: 24 }, (_, index) => (
                  <Skeleton key={index} className="h-11 w-11" />
                ))}
              </div>
              <Skeleton className="mt-5 h-4 w-72" />
            </Card>
          )}

          {state.phase === 'error' && (
            <Alert tone="danger" title="Availability unavailable" role="alert">
              <p>{state.message}</p>
              <div className="mt-3">
                <Button variant="secondary" onClick={retry}>
                  <RefreshCw aria-hidden="true" className="size-4" />
                  Try again
                </Button>
              </div>
            </Alert>
          )}

          {state.phase === 'ready' && (
            <Card>
              <SeatMap
                coaches={state.data.coaches}
                selected={seats}
                maxSeats={maxSeats}
                onToggle={handleToggle}
                coachClassLabel={(coachCode) => coachClass(trip.trainId, coachCode)}
              />
            </Card>
          )}
        </div>

        {/* Sticky sidebar (mobile: stacks below; continue also in bottom bar) */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <h2 className="text-base font-semibold text-neutral-900">Your trip</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Train</dt>
                <dd className="text-right font-semibold tabular-nums text-neutral-800">
                  {trip.trainNumber} · {trip.trainName}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Journey</dt>
                <dd className="text-right font-semibold tabular-nums text-neutral-800">
                  {origin} {formatTime(trip.departureTime)} → {destination}{' '}
                  {formatTime(trip.arrivalTime)}
                  {trip.dayOffset > 0 && (
                    <span className="ml-1 text-warning-700">+{trip.dayOffset} day</span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Date</dt>
                <dd className="text-right text-neutral-800">{formatDate(date)}</dd>
              </div>
            </dl>

            {state.phase === 'ready' && (
              <HoldCountdown
                key={`${queryKey}-${state.seq}`}
                seconds={state.data.holdExpiresInMinutes * 60}
                onExpire={handleExpire}
                className="mt-4"
              />
            )}

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Selected seats
              </p>
              {noneSelected ? (
                <p className="text-sm text-neutral-600">
                  None yet — pick {maxSeats === 1 ? 'a seat' : `up to ${maxSeats}`} on the map.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {seats.map((seat) => (
                    <li
                      key={`${seat.coachCode}-${seat.seat}`}
                      className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700"
                    >
                      <Armchair aria-hidden="true" className="size-3.5" />
                      {seat.coachCode}-{seat.seat}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <FareSummary trainId={trip.trainId} seats={seats} className="hidden lg:block" />

          <div className="hidden lg:block">
            <Button
              size="lg"
              className="w-full"
              disabled={noneSelected}
              onClick={() => router.push('/bookings/passengers')}
            >
              Continue to passengers
            </Button>
            {noneSelected && (
              <p className="mt-2 text-center text-xs text-neutral-600">
                Select at least one seat to continue.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile action bar (UX-3 §3.4) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white p-3 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-neutral-600">
              {seats.length} seat{seats.length === 1 ? '' : 's'}
            </p>
            <p className="text-base font-bold tabular-nums text-neutral-900">
              {formatCurrency(estimateFare(trip.trainId, seats).amount)}
            </p>
          </div>
          <Button
            disabled={noneSelected}
            onClick={() => router.push('/bookings/passengers')}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
