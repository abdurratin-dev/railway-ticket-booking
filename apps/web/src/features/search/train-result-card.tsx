import Link from 'next/link';
import { Clock, ArrowRight, TrainFront } from 'lucide-react';
import type { SearchResult } from '@railway/contracts';
import { Badge } from '@/components/ui/card';
import { formatDuration, formatTime } from '@/lib/format';
import { stationLabel } from '@/lib/mock/data';

/**
 * Train result card (UX-2 §2.2): number + name, availability, times with
 * duration between them, origin/destination codes, actions.
 * Times are tabular; "+1 day" chip when arrival is on the next day (EC-008).
 */
export function TrainResultCard({
  result,
  searchParams,
}: {
  result: SearchResult;
  searchParams: { origin: string; destination: string; date: string };
}) {
  const query = new URLSearchParams(searchParams);
  const scheduleHref = `/trains/${result.trainId}?${query.toString()}`;
  const selectHref = `/trains/${result.trainId}?${query.toString()}#select`;

  const originStation = stationLabel(searchParams.origin);
  const destinationStation = stationLabel(searchParams.destination);

  return (
    <article className="rounded-md border border-neutral-200 bg-white p-4 transition-shadow duration-150 ease-rail hover:shadow-2 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold text-neutral-900">
          <TrainFront aria-hidden="true" className="size-4 text-primary-600" />
          <span className="tabular-nums">{result.trainNumber}</span>
          <span className="text-neutral-600">{result.trainName}</span>
        </p>
        <Badge
          tone={result.seatsAvailable > 0 ? 'success' : 'danger'}
          icon={<span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
        >
          {result.seatsAvailable > 0
            ? `${result.seatsAvailable} seats available`
            : 'No seats available'}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1">
        <p className="text-2xl font-bold tabular-nums text-neutral-900">
          {formatTime(result.departureTime)}
        </p>
        <div className="flex items-center gap-2 text-xs text-neutral-600">
          <span aria-hidden="true" className="h-px flex-1 bg-neutral-200" />
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Clock aria-hidden="true" className="size-3.5" />
            {formatDuration(result.durationMinutes)}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-neutral-200" />
        </div>
        <div className="flex items-center gap-1.5">
          <p className="text-2xl font-bold tabular-nums text-neutral-900">
            {formatTime(result.arrivalTime)}
          </p>
          {result.dayOffset > 0 && (
            <span className="rounded-full bg-warning-50 px-2 py-0.5 text-xs font-semibold text-warning-700">
              +{result.dayOffset} day
            </span>
          )}
        </div>

        <p className="text-sm text-neutral-600">{originStation}</p>
        <p className="text-center text-xs text-neutral-600">
          {result.stopsTouched === 0
            ? 'Direct'
            : `${result.stopsTouched} stop${result.stopsTouched > 1 ? 's' : ''}`}
        </p>
        <p className="text-right text-sm text-neutral-600">{destinationStation}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
        <ul className="flex flex-wrap gap-2" aria-label="Classes">
          {result.classes.map((cls) => (
            <li key={cls.class}>
              <Badge tone="primary">
                {cls.class.replace('_', ' ')} · {cls.seatsAvailable}
              </Badge>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Link
            href={scheduleHref}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            View schedule
          </Link>
          <Link
            href={selectHref}
            aria-label={`Select seats for train ${result.trainNumber} ${result.trainName}`}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-md bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Select
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
