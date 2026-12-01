'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, SearchX, RefreshCw } from 'lucide-react';
import type { Paginated, SearchResult } from '@railway/contracts';
import { SearchForm } from '@/features/search/search-form';
import { TrainResultCard } from '@/features/search/train-result-card';
import { Alert, Card, Skeleton } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { SelectField } from '@/components/ui/field';
import { ApiError, searchTrains } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { formatDate } from '@/lib/format';
import { stationLabel } from '@/lib/mock/data';

/** Sort options — provisional set ⏳ Q-10 (FR-003/AC-005). */
const SORTS = [
  { value: 'departure_asc', label: 'Departure (earliest)' },
  { value: 'departure_desc', label: 'Departure (latest)' },
  { value: 'duration_asc', label: 'Duration (shortest)' },
] as const;

type SortValue = (typeof SORTS)[number]['value'];

const SORT_VALUES: readonly string[] = SORTS.map((option) => option.value);

/** Values only come from our own <option> list; guard instead of asserting. */
function isSortValue(value: string): value is SortValue {
  return SORT_VALUES.includes(value);
}

type LoadState =
  | { phase: 'loading'; key: string }
  | { phase: 'error'; key: string; message: string }
  | { phase: 'ready'; key: string; data: Paginated<SearchResult> };

export function SearchResults() {
  const router = useRouter();
  const params = useSearchParams();
  const origin = params.get('origin') ?? '';
  const destination = params.get('destination') ?? '';
  const date = params.get('date') ?? '';

  const [sort, setSort] = useState<SortValue>('departure_asc');
  const [editOpen, setEditOpen] = useState(false);

  const queryKey = `${origin}|${destination}|${date}|${sort}`;
  const [raw, setRaw] = useState<LoadState>({ phase: 'loading', key: '' });

  // Results for a previous query are stale — show loading until the current
  // key's data arrives (derived during render, no effect-side setState).
  const state: LoadState = raw.key === queryKey ? raw : { phase: 'loading', key: queryKey };

  const runSearch = useCallback(() => {
    searchTrains({ origin, destination, date, sort }).then(
      (data) => setRaw({ phase: 'ready', key: queryKey, data }),
      (error: unknown) => {
        const message =
          error instanceof ApiError
            ? errorCopy(error.code)
            : 'Something went wrong. Please try again.';
        setRaw({ phase: 'error', key: queryKey, message });
      },
    );
  }, [origin, destination, date, sort, queryKey]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  // Retry from the error UI (event handler — loading can be set synchronously).
  const retry = () => {
    setRaw({ phase: 'loading', key: queryKey });
    void runSearch();
  };

  // Missing params (direct URL visit) — send the user back to search (AC-004).
  if (origin === '' || destination === '' || date === '') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Alert tone="warning" title="Search incomplete">
          Choose an origin, destination, and date to see trains.
        </Alert>
        <div className="mt-4">
          <LinkButton href="/">Start a new search</LinkButton>
        </div>
      </div>
    );
  }

  const heading = `${stationLabel(origin)} → ${stationLabel(destination)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Edit search
      </button>

      {/* Query summary */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">{heading}</h1>
          <p className="mt-1 text-sm text-neutral-600">{formatDate(date)}</p>
        </div>
        <Button variant="secondary" onClick={() => setEditOpen((open) => !open)}>
          {editOpen ? 'Hide search form' : 'Change search'}
        </Button>
      </div>

      {editOpen && (
        <Card className="mt-4">
          <SearchForm
            initialValues={{ origin, destination, date }}
            autoFocus
          />
        </Card>
      )}

      {/* Sort — provisional set ⏳ Q-10 */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="w-56">
          <SelectField
            id="search-sort"
            label="Sort by"
            value={sort}
            onChange={(event) => {
              const next = event.target.value;
              if (isSortValue(next)) setSort(next);
            }}
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>
        {state.phase === 'ready' && (
          <p className="pb-1 text-sm text-neutral-600" aria-live="polite">
            {state.data.meta.total === 0
              ? 'No trains found'
              : `${state.data.meta.total} train${state.data.meta.total === 1 ? '' : 's'} found`}
          </p>
        )}
      </div>

      {/* States: loading / error / ready / empty (UX-7 §7.1) */}
      <div className="mt-4">
        {state.phase === 'loading' && (
          <ul aria-busy="true" aria-label="Searching for trains" className="grid gap-3">
            {[0, 1, 2].map((index) => (
              <li key={index} className="rounded-md border border-neutral-200 bg-white p-4 sm:p-5">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-4 h-10 w-full" />
                <Skeleton className="mt-4 h-11 w-full" />
              </li>
            ))}
          </ul>
        )}

        {state.phase === 'error' && (
          <Alert tone="danger" title="Search failed" role="alert">
            <p>{state.message}</p>
            <div className="mt-3">
              <Button variant="secondary" onClick={retry}>
                <RefreshCw aria-hidden="true" className="size-4" />
                Try again
              </Button>
            </div>
          </Alert>
        )}

        {state.phase === 'ready' && state.data.items.length === 0 && (
          <Card className="text-center">
            <SearchX aria-hidden="true" className="mx-auto size-10 text-neutral-400" />
            <h2 className="mt-3 text-lg font-semibold text-neutral-900">
              No trains on this route for that date
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Try a different date or another route — trains may not run every day.
            </p>
            <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                Change date
              </Button>
              <LinkButton href="/" variant="secondary">
                Change route
              </LinkButton>
            </div>
          </Card>
        )}

        {state.phase === 'ready' && state.data.items.length > 0 && (
          <ul className="grid gap-3">
            {state.data.items.map((result) => (
              <li key={result.scheduleId}>
                <TrainResultCard
                  result={result}
                  searchParams={{ origin, destination, date }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
