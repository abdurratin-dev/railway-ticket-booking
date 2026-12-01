'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Ban, Banknote, Gauge, RefreshCw, Ticket } from 'lucide-react';
import type { AdminStats } from '@/lib/mock/api-admin';
import { getAdminStats } from '@/lib/mock/api-admin';
import { Alert, Card, Skeleton } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusPill } from '@/components/ui/status-pill';
import { ApiError } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { formatCurrency, formatDate, formatDateTime, todayISO } from '@/lib/format';
import { stationLabel } from '@/lib/mock/data';

/**
 * Admin overview (UX-4 §4.2): four metric cards + the last 8 bookings.
 * The metric set itself is provisional (⏳ Q-19) — placeholders until the
 * stakeholder confirms which numbers matter.
 */

type LoadState =
  | { phase: 'loading'; key: string }
  | { phase: 'error'; key: string; message: string }
  | { phase: 'ready'; key: string; stats: AdminStats };

export function AdminOverview() {
  const queryKey = 'admin-stats';
  const [raw, setRaw] = useState<LoadState>({ phase: 'loading', key: '' });

  const state: LoadState = raw.key === queryKey ? raw : { phase: 'loading', key: queryKey };

  const load = useCallback(() => {
    getAdminStats().then(
      (stats) => setRaw({ phase: 'ready', key: queryKey, stats }),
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
  }, [queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setRaw({ phase: 'loading', key: queryKey });
    load();
  };

  const metrics =
    state.phase === 'ready'
      ? [
          {
            id: 'bookings',
            label: 'Bookings today',
            value: String(state.stats.bookingsToday),
            icon: Ticket,
          },
          {
            id: 'revenue',
            label: 'Revenue today',
            value: formatCurrency(state.stats.revenueToday),
            icon: Banknote,
          },
          {
            id: 'cancellations',
            label: 'Cancellations today',
            value: String(state.stats.cancellationsToday),
            icon: Ban,
          },
          {
            id: 'occupancy',
            label: 'Occupancy (today)',
            value: `${state.stats.occupancyPercent}%`,
            icon: Gauge,
          },
        ]
      : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Overview</h1>
          <p className="mt-1 text-sm text-neutral-600">{formatDate(todayISO())}</p>
        </div>
        <Button variant="secondary" onClick={retry} loading={state.phase === 'loading'}>
          <RefreshCw aria-hidden="true" className="size-4" />
          Refresh
        </Button>
      </div>

      {state.phase === 'error' && (
        <Alert tone="danger" title="Metrics unavailable" role="alert" className="mt-4">
          <p>{state.message}</p>
          <div className="mt-3">
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
          </div>
        </Alert>
      )}

      {/* Metric cards (provisional set ⏳ Q-19) */}
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {state.phase === 'loading' &&
          Array.from({ length: 4 }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-28 w-full" />
            </li>
          ))}
        {state.phase === 'ready' &&
          metrics.map((metric) => (
            <li key={metric.id}>
              <Card className="h-full">
                <p className="flex items-center gap-2 text-sm font-semibold text-neutral-600">
                  <metric.icon aria-hidden="true" className="size-4 text-primary-600" />
                  {metric.label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900">
                  {metric.value}
                </p>
              </Card>
            </li>
          ))}
      </ul>

      <p className="mt-3 text-xs text-neutral-600">
        Metric set is provisional ⏳ Q-19 — placeholders until confirmed.
      </p>

      {/* Recent bookings */}
      <Card className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-neutral-900">Recent bookings</h2>
          <span
            className="text-xs text-neutral-500"
            title="The full bookings table arrives with the backend phase"
          >
            Full list — later phase
          </span>
        </div>

        {state.phase === 'loading' && (
          <div className="mt-4 space-y-2" aria-busy="true">
            <span className="sr-only">Loading recent bookings…</span>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        )}

        {state.phase === 'ready' && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <caption className="sr-only">The eight most recent bookings across all users</caption>
              <thead>
                <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    PNR
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Route
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Booked at
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {state.stats.recent.map((row) => (
                  <tr key={row.pnr} className="border-b border-neutral-100 last:border-0">
                    <th
                      scope="row"
                      className="py-2.5 pr-3 text-left font-mono text-xs font-bold tracking-wider text-neutral-900"
                    >
                      <Link
                        href={`/bookings/${row.pnr}`}
                        className="rounded-sm text-primary-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                      >
                        {row.pnr}
                      </Link>
                    </th>
                    <td className="py-2.5 pr-3 text-neutral-600">
                      {stationLabel(row.origin)} → {stationLabel(row.destination)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusPill status={row.status} />
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-neutral-600">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-neutral-900">
                      {formatCurrency(row.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
