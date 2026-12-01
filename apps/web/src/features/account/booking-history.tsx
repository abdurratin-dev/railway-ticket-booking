'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Inbox, RefreshCw, Ticket } from 'lucide-react';
import type { BookingSummary, UserPublic } from '@railway/contracts';
import { AuthGuard } from './auth-guard';
import { Alert, Card, Skeleton } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { SelectField } from '@/components/ui/field';
import { StatusPill } from '@/components/ui/status-pill';
import { ApiError, listOwnBookings } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { formatCurrency, formatDate } from '@/lib/format';
import { stationLabel } from '@/lib/mock/data';

/**
 * Booking history (US-010, UX-3 §3.8): newest-first list of the signed-in
 * customer's bookings with a status filter and links to the ticket page.
 * Filter set is provisional ⏳ Q-10 (decided: by booking status only).
 */

type StatusFilter = 'all' | 'confirmed' | 'pending' | 'cancelled';

const FILTERS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All bookings' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Awaiting payment' },
  { value: 'cancelled', label: 'Cancelled' },
];

function isStatusFilter(value: string): value is StatusFilter {
  return FILTERS.some((entry) => entry.value === value);
}

type LoadState =
  | { phase: 'loading'; key: string }
  | { phase: 'error'; key: string; message: string }
  | { phase: 'ready'; key: string; rows: BookingSummary[] };

export function BookingHistory() {
  return <AuthGuard>{(user) => <BookingHistoryContent user={user} />}</AuthGuard>;
}

function BookingHistoryContent({ user }: { user: UserPublic }) {
  const router = useRouter();
  const queryKey = user.id;
  const [raw, setRaw] = useState<LoadState>({ phase: 'loading', key: '' });
  const [filter, setFilter] = useState<StatusFilter>('all');

  // Stale-by-key derivation (same pattern as search-results: no setState in
  // the effect body — a changed user shows loading until the fetch resolves).
  const state: LoadState = raw.key === queryKey ? raw : { phase: 'loading', key: queryKey };

  const load = useCallback(() => {
    listOwnBookings(user.id).then(
      (rows) => setRaw({ phase: 'ready', key: queryKey, rows }),
      (error: unknown) =>
        setRaw({
          phase: 'error',
          key: queryKey,
          message:
            error instanceof ApiError
              ? errorCopy(error.code)
              : 'Something went wrong. Please try again.',
        }),
    );
  }, [user.id, queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setRaw({ phase: 'loading', key: queryKey });
    load();
  };

  const rows =
    state.phase === 'ready' && filter !== 'all'
      ? state.rows.filter((row) => row.status === filter)
      : state.phase === 'ready'
        ? state.rows
        : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">My bookings</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {state.phase === 'ready'
              ? `${state.rows.length} booking${state.rows.length === 1 ? '' : 's'} on this account`
              : 'Your tickets and booking history.'}
          </p>
        </div>
        <div className="w-full sm:w-56">
          <SelectField
            id="booking-filter"
            label="Filter by status"
            value={filter}
            onChange={(event) => {
              const value = event.target.value;
              if (isStatusFilter(value)) setFilter(value);
            }}
          >
            {FILTERS.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      <div className="mt-5">
        {state.phase === 'loading' && (
          <ul className="space-y-3" aria-busy="true">
            <li className="sr-only">Loading your bookings…</li>
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index}>
                <Skeleton className="h-20 w-full" />
              </li>
            ))}
          </ul>
        )}

        {state.phase === 'error' && (
          <Alert tone="danger" title="Bookings unavailable" role="alert">
            <p>{state.message}</p>
            <div className="mt-3">
              <Button variant="secondary" onClick={retry}>
                <RefreshCw aria-hidden="true" className="size-4" />
                Try again
              </Button>
            </div>
          </Alert>
        )}

        {state.phase === 'ready' && rows.length === 0 && state.rows.length === 0 && (
          <Card className="text-center">
            <Ticket aria-hidden="true" className="mx-auto size-10 text-neutral-400" />
            <h2 className="mt-3 text-base font-semibold text-neutral-900">No bookings yet</h2>
            <p className="mt-1 text-sm text-neutral-600">
              When you book a trip it will show up here with its ticket and status.
            </p>
            <div className="mt-4 flex justify-center">
              <LinkButton href="/">Search trains</LinkButton>
            </div>
          </Card>
        )}

        {state.phase === 'ready' && rows.length === 0 && state.rows.length > 0 && (
          <Card className="text-center">
            <Inbox aria-hidden="true" className="mx-auto size-10 text-neutral-400" />
            <h2 className="mt-3 text-base font-semibold text-neutral-900">
              Nothing matches this filter
            </h2>
            <p className="mt-1 text-sm text-neutral-600">No bookings with the status you picked.</p>
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" onClick={() => setFilter('all')}>
                Show all bookings
              </Button>
            </div>
          </Card>
        )}

        {rows.length > 0 && (
          <ul className="space-y-3">
            {rows.map((row) => (
              <li key={row.pnr}>
                <button
                  type="button"
                  onClick={() => router.push(`/bookings/${row.pnr}`)}
                  aria-label={`Booking ${row.pnr}, ${stationLabel(row.origin)} to ${stationLabel(
                    row.destination,
                  )}, ${formatDate(row.date)}, ${row.status}`}
                  className="flex w-full items-center gap-3 rounded-md border border-neutral-200 bg-white p-4 text-left shadow-1 transition-colors duration-150 ease-rail hover:border-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm font-bold tracking-wider text-neutral-900">
                      {row.pnr}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-neutral-600">
                      {stationLabel(row.origin)} → {stationLabel(row.destination)} ·{' '}
                      {formatDate(row.date)} · {row.seatCount} seat
                      {row.seatCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <StatusPill status={row.status} />
                  </div>
                  <p className="whitespace-nowrap text-sm font-bold tabular-nums text-neutral-900">
                    {formatCurrency(row.totalAmount)}
                  </p>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
