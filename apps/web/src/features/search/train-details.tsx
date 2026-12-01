'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CalendarDays, Clock, MapPin } from 'lucide-react';
import type { Schedule, SearchResult, TrainSummary } from '@railway/contracts';
import { Badge, Card, CardTitle, Skeleton } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { Alert } from '@/components/ui/card';
import { ApiError, getSchedule, getSearchResult, getTrain } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { formatDate, formatDuration, formatTime } from '@/lib/format';
import { findStation, stationLabel } from '@/lib/mock/data';
import { startFlow } from '@/lib/booking-flow';

/**
 * Train details / schedule (US-003, FR-002) — UX-3 §3.3 as a page:
 * train header, full stop list with times and +N day markers, per-class
 * availability, and the "Select seats" CTA that starts the booking flow.
 */

type LoadState =
  | { phase: 'loading'; key: string }
  | { phase: 'error'; key: string; message: string }
  | { phase: 'ready'; key: string; train: TrainSummary; schedule: Schedule; result: SearchResult };

export function TrainDetails({ trainId }: { trainId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const origin = params.get('origin') ?? '';
  const destination = params.get('destination') ?? '';
  const date = params.get('date') ?? '';

  const queryKey = `${trainId}|${origin}|${destination}|${date}`;
  const [raw, setRaw] = useState<LoadState>({ phase: 'loading', key: '' });

  // Data for a previous train/route is stale — show loading until the
  // current key arrives (derived during render, no effect-side setState).
  const state: LoadState = raw.key === queryKey ? raw : { phase: 'loading', key: queryKey };

  const load = useCallback(() => {
    Promise.all([getTrain(trainId), getSchedule(trainId)])
      .then(([train, schedule]) => {
        if (origin === '' || destination === '' || date === '') {
          setRaw({
            phase: 'ready',
            key: queryKey,
            train,
            schedule,
            result: buildStubResult(train),
          });
          return null;
        }
        return getSearchResult(trainId, origin, destination, date).then((result) => {
          setRaw({ phase: 'ready', key: queryKey, train, schedule, result });
        });
      })
      .catch((error: unknown) => {
        const message =
          error instanceof ApiError
            ? errorCopy(error.code)
            : 'Something went wrong. Please try again.';
        setRaw({ phase: 'error', key: queryKey, message });
      });
  }, [trainId, origin, destination, date, queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  // Retry from the error UI (event handler — loading can be set synchronously).
  const retry = () => {
    setRaw({ phase: 'loading', key: queryKey });
    void load();
  };

  if (state.phase === 'loading') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8" aria-busy="true">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-3 h-8 w-64" />
        <Card className="mt-6">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="mt-4 h-24 w-full" />
        </Card>
      </div>
    );
  }

  if (state.phase === 'error') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Alert tone="danger" title="Could not load this train" role="alert">
          <p>{state.message}</p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
            <LinkButton href="/search" variant="secondary">
              Back to results
            </LinkButton>
          </div>
        </Alert>
      </div>
    );
  }

  const { train, schedule, result } = state;
  const hasTripContext = origin !== '' && destination !== '' && date !== '';

  const selectSeats = () => {
    if (!hasTripContext) {
      router.push('/');
      return;
    }
    startFlow({ trip: result, origin, destination, date });
    router.push('/bookings/seats');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {hasTripContext && (
        <LinkButton
          href={`/search?origin=${origin}&destination=${destination}&date=${date}`}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-2"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to results
        </LinkButton>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-primary-600 tabular-nums">
            Train {train.number}
          </p>
          <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">{train.name}</h1>
        </div>
        {hasTripContext && <Badge tone="success">{result.seatsAvailable} seats available</Badge>}
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-600">
        <span className="flex items-center gap-1.5">
          <CalendarDays aria-hidden="true" className="size-4" />
          {schedule.days.join(' · ')}
        </span>
        <span className="text-neutral-600">
          Valid {formatDate(schedule.activeFrom)} – {formatDate(schedule.activeTo)}
        </span>
      </p>

      {hasTripContext && (
        <p className="mt-4 rounded-md border border-primary-600/30 bg-primary-50 p-4 text-sm font-semibold text-primary-600">
          {stationLabel(origin)} dep {formatTime(result.departureTime)} →{' '}
          {stationLabel(destination)} arr {formatTime(result.arrivalTime)}
          {result.dayOffset > 0 ? ` (+${result.dayOffset} day)` : ''} · {formatDate(date)} ·{' '}
          {formatDuration(result.durationMinutes)}
        </p>
      )}

      {/* Full schedule (US-003) */}
      <section aria-labelledby="schedule-heading" className="mt-6">
        <CardTitle as="h2" className="mb-3">
          <span id="schedule-heading">Schedule &amp; stops</span>
        </CardTitle>
        <Card>
          <ol className="relative space-y-0">
            {schedule.stops.map((stop, index) => {
              const isFirst = index === 0;
              const isLast = index === schedule.stops.length - 1;
              const station = findStation(stop.stationCode);
              const isOrigin = hasTripContext && stop.stationCode === origin;
              const isDestination = hasTripContext && stop.stationCode === destination;
              return (
                <li
                  key={`${stop.stationCode}-${index}`}
                  className="relative flex gap-4 pb-6 last:pb-0"
                >
                  {/* Timeline rail */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[7px] top-4 h-full w-px bg-neutral-200"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={[
                      'relative z-10 mt-1.5 size-[15px] shrink-0 rounded-full border-2 bg-white',
                      isOrigin || isDestination
                        ? 'border-primary-600'
                        : isFirst || isLast
                          ? 'border-neutral-800'
                          : 'border-neutral-400',
                    ].join(' ')}
                  />
                  <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div>
                      <p
                        className={[
                          'font-semibold',
                          isOrigin || isDestination ? 'text-primary-600' : 'text-neutral-900',
                        ].join(' ')}
                      >
                        {station ? `${station.name} (${station.code})` : stop.stationCode}
                        {isOrigin && <span className="ml-2 text-xs font-normal">boarding</span>}
                        {isDestination && (
                          <span className="ml-2 text-xs font-normal">alighting</span>
                        )}
                      </p>
                      {stop.arrivalTime !== undefined && (
                        <p className="text-sm text-neutral-600 tabular-nums">
                          <MapPin aria-hidden="true" className="mr-1 inline size-3.5" />
                          Arrives {formatTime(stop.arrivalTime)}
                          {stop.dayOffset > 0 && (
                            <span className="ml-1 text-warning-700">(+{stop.dayOffset} day)</span>
                          )}
                        </p>
                      )}
                    </div>
                    {(!isLast || stop.arrivalTime === undefined) && (
                      <p className="text-sm font-semibold text-neutral-800 tabular-nums">
                        <Clock
                          aria-hidden="true"
                          className="mr-1 inline size-3.5 text-neutral-400"
                        />
                        Dep {formatTime(stop.departureTime)}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      </section>

      {/* Classes */}
      <section aria-labelledby="classes-heading" className="mt-6">
        <CardTitle as="h2" className="mb-3">
          <span id="classes-heading">Travel class</span>
        </CardTitle>
        <ul className="grid gap-3 sm:grid-cols-3">
          {train.coaches.map((coach) => (
            <li key={coach.coachCode}>
              <Card className="h-full">
                <p className="text-sm text-neutral-600">Coach {coach.coachCode}</p>
                <p className="mt-1 font-semibold text-neutral-900">
                  {coach.class?.replace('_', ' ') ?? 'Sleeper'}
                </p>
                <p className="mt-2 text-sm tabular-nums text-neutral-600">
                  {coach.seatCount} seats
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/* CTA */}
      <div
        className="sticky bottom-0 mt-8 border-t border-neutral-200 bg-white/95 py-4 backdrop-blur"
        id="select"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-600">
            {hasTripContext
              ? `${formatDate(date)} · ${stationLabel(origin)} → ${stationLabel(destination)}`
              : 'Choose a route to see fares and pick seats'}
          </p>
          <Button size="lg" onClick={selectSeats} disabled={!hasTripContext}>
            Select seats
            <ArrowRight aria-hidden="true" className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Result stub when the page is visited without trip context (direct link). */
function buildStubResult(train: TrainSummary): SearchResult {
  return {
    scheduleId: `stub_${train.id}`,
    trainId: train.id,
    trainNumber: train.number,
    trainName: train.name,
    departureTime: '00:00',
    arrivalTime: '00:00',
    dayOffset: 0,
    durationMinutes: 0,
    stopsTouched: 0,
    seatsAvailable: 0,
    classes: [],
  };
}
