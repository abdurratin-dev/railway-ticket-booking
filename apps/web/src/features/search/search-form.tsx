'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, Search } from 'lucide-react';
import { searchQuerySchema, fieldErrors, type SearchQueryInput } from '@railway/contracts';
import { Button } from '@/components/ui/button';
import { SelectField, TextField } from '@/components/ui/field';
import { STATIONS } from '@/lib/mock/data';
import { isPastDate, todayISO } from '@/lib/format';
import { cn } from '@/lib/cn';

/**
 * SearchBar (UX-2 §2.2): origin, destination, date + swap button.
 * Desktop: horizontal row inside the hero card; mobile: stacked fields.
 * Inline validation on blur + submit (AC-003/AC-004) — a past date is
 * rejected before any query runs.
 */

export interface SearchFormProps {
  initialValues?: Partial<SearchQueryInput>;
  /** `hero` = dark hero variant; `card` = plain white card (search page). */
  variant?: 'hero' | 'card';
  autoFocus?: boolean;
}

interface FormErrors {
  origin?: string;
  destination?: string;
  date?: string;
}

function validate(values: SearchQueryInput): FormErrors {
  const parsed = searchQuerySchema.safeParse(values);
  const errors: FormErrors = parsed.success ? {} : fieldErrors(parsed.error.issues);
  if (parsed.success && isPastDate(parsed.data.date)) {
    errors.date = 'Choose today or a future date.';
  }
  return errors;
}

export function SearchForm({ initialValues, variant = 'hero', autoFocus }: SearchFormProps) {
  const router = useRouter();
  const [origin, setOrigin] = useState(initialValues?.origin ?? '');
  const [destination, setDestination] = useState(initialValues?.destination ?? '');
  const [date, setDate] = useState(initialValues?.date ?? todayISO());
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const values: SearchQueryInput = { origin, destination, date };

  const showError = (field: keyof FormErrors): string | undefined =>
    touched[field] === true ? errors[field] : undefined;

  // Computed once so exactOptionalPropertyTypes can narrow the spread below.
  const originError = showError('origin');
  const destinationError = showError('destination');
  const dateError = showError('date');

  const revalidate = (next: Partial<SearchQueryInput>) => {
    const merged = { ...values, ...next };
    setErrors(validate(merged));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setTouched({ origin: true, destination: true, date: true });
    if (Object.keys(found).length > 0) {
      // Focus the first invalid field (AC-004 — no query executed).
      const first = found.origin !== undefined ? 'origin' : found.destination !== undefined ? 'destination' : 'date';
      document.getElementById(`search-${first}`)?.focus();
      return;
    }
    const params = new URLSearchParams({
      origin: values.origin,
      destination: values.destination,
      date: values.date,
    });
    router.push(`/search?${params.toString()}`);
  };

  const swap = () => {
    setOrigin(destination);
    setDestination(origin);
    revalidate({ origin: destination, destination: origin });
  };

  const isHero = variant === 'hero';

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <div
        className={cn(
          'grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr_auto] lg:items-end',
        )}
      >
        <div>
          <SelectField
            id="search-origin"
            label="From"
            required
            value={origin}
            onChange={(event) => {
              setOrigin(event.target.value);
              revalidate({ origin: event.target.value });
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, origin: true }));
              revalidate({});
            }}
            {...(originError !== undefined ? { error: originError } : {})}
          >
            <option value="">Choose origin</option>
            {STATIONS.map((station) => (
              <option key={station.code} value={station.code}>
                {station.name} ({station.code})
              </option>
            ))}
          </SelectField>
        </div>

        <div className="flex justify-center lg:pb-1">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className={cn(
              'flex size-11 items-center justify-center rounded-md border transition-colors duration-150 ease-rail',
              isHero
                ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100',
            )}
          >
            <ArrowLeftRight aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div>
          <SelectField
            id="search-destination"
            label="To"
            required
            value={destination}
            onChange={(event) => {
              setDestination(event.target.value);
              revalidate({ destination: event.target.value });
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, destination: true }));
              revalidate({});
            }}
            {...(destinationError !== undefined ? { error: destinationError } : {})}
          >
            <option value="">Choose destination</option>
            {STATIONS.map((station) => (
              <option key={station.code} value={station.code}>
                {station.name} ({station.code})
              </option>
            ))}
          </SelectField>
        </div>

        <div>
          <TextField
            id="search-date"
            label="Date"
            type="date"
            required
            min={todayISO()}
            value={date}
            hint="YYYY-MM-DD"
            onChange={(event) => {
              setDate(event.target.value);
              revalidate({ date: event.target.value });
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, date: true }));
              revalidate({});
            }}
            {...(dateError !== undefined ? { error: dateError } : {})}
            {...(autoFocus === true ? { autoFocus: true } : {})}
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-1">
          <Button type="submit" size="lg" className="w-full sm:w-auto lg:min-w-36">
            <Search aria-hidden="true" className="size-5" />
            Search trains
          </Button>
        </div>
      </div>
    </form>
  );
}
