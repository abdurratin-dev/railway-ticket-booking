'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Users } from 'lucide-react';
import type { Passenger, SeatRef } from '@railway/contracts';
import { passengerNameSchema } from '@railway/contracts';
import { BOOKING_STEPS } from './booking-steps';
import { FlowEmpty } from './flow-empty';
import { Stepper } from '@/components/ui/stepper';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { passengersEqual, useBookingFlow } from '@/lib/booking-flow';
import { useToast } from '@/lib/providers/toast-provider';
import { ApiError, createBooking } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { formatCurrency } from '@/lib/format';
import { estimateFare } from '@/lib/mock/fare';

/**
 * Booking step 2/4 — passengers (US-006, AC-011): one card per selected
 * seat, name required, inline validation on blur + submit. Continuing
 * creates the pending booking (docs/02-architecture 4.2: passengers →
 * POST /bookings → 201 { pnr }); a lost seat race sends the user back.
 */

function seatId(seat: SeatRef): string {
  return `${seat.coachCode}-${seat.seat}`;
}

type Errors = Record<string, string | undefined>;

export function PassengerForm() {
  const router = useRouter();
  const { flow, seats, passengers, pnr, setSeats, setPassengers, completeFlow } =
    useBookingFlow();
  const { toast } = useToast();

  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      seats.map((seat) => [
        seatId(seat),
        passengers.find((p) => seatId(p) === seatId(seat))?.name ?? '',
      ]),
    ),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (flow === null || seats.length === 0) {
    return (
      <FlowEmpty
        title="No seats selected"
        message="Pick your seats first — passenger details follow the seat selection."
      />
    );
  }

  const showError = (id: string): string | undefined =>
    touched[id] === true ? errors[id] : undefined;

  const validateName = (value: string): string | undefined => {
    const parsed = passengerNameSchema.safeParse(value);
    return parsed.success ? undefined : parsed.error.issues[0]?.message;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const next: Passenger[] = seats.map((seat) => ({
      name: (names[seatId(seat)] ?? '').trim(),
      coachCode: seat.coachCode,
      seat: seat.seat,
    }));

    const found: Errors = {};
    for (const passenger of next) {
      const message = validateName(passenger.name);
      if (message !== undefined) found[seatId(passenger)] = message;
    }
    const allTouched: Record<string, boolean> = {};
    for (const seat of seats) allTouched[seatId(seat)] = true;
    setTouched(allTouched);
    setErrors(found);

    const firstInvalid = next.find((passenger) => found[seatId(passenger)] !== undefined);
    if (firstInvalid !== undefined) {
      document.getElementById(`passenger-${seatId(firstInvalid)}`)?.focus();
      return;
    }

    // Booking already exists and the order did not change — reuse it.
    if (pnr !== null && passengersEqual(passengers, next)) {
      router.push('/bookings/summary');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    setPassengers(next);
    createBooking({
      trip: flow.trip,
      origin: flow.origin,
      destination: flow.destination,
      date: flow.date,
      seats,
      passengers: next.map((passenger) => ({ name: passenger.name })),
    }).then(
      (booking) => {
        completeFlow(booking.pnr);
        setSubmitting(false);
        router.push('/bookings/summary');
      },
      (error: unknown) => {
        setSubmitting(false);
        if (!(error instanceof ApiError)) {
          setFormError('Something went wrong. Please try again.');
          return;
        }
        if (error.code === 'SEAT_UNAVAILABLE') {
          // AC-008: revert the taken seat and return to the map (toast
          // survives navigation — the provider lives at the app root).
          const match = /^Seat (\S+) was just taken/u.exec(error.message);
          const id = match?.[1];
          if (id !== undefined) {
            const [coachCode = '', seat = ''] = id.split('-');
            setSeats(seats.filter((s) => !(s.coachCode === coachCode && s.seat === seat)));
          }
          toast({ variant: 'error', message: error.message });
          router.push('/bookings/seats');
          return;
        }
        setFormError(errorCopy(error.code));
      },
    );
  };

  const fare = estimateFare(flow.trip.trainId, seats);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:pb-8">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to seats
      </button>

      <div className="mt-2">
        <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Passenger details</h1>
        <p className="mt-1 text-sm text-neutral-600">
          One name per seat — exactly as shown on the ID you will travel with.
        </p>
      </div>

      <Stepper steps={BOOKING_STEPS} currentId="passengers" className="mt-5" />

      <form onSubmit={onSubmit} noValidate className="mt-6">
        {formError !== null && (
          <Alert tone="danger" title="Could not create the booking" role="alert">
            {formError}
          </Alert>
        )}

        <ul className="mt-4 grid gap-4 lg:grid-cols-2">
          {seats.map((seat) => {
            const id = seatId(seat);
            const error = showError(id);
            return (
              <li key={id}>
                <Card>
                  <div className="mb-3 flex items-center gap-2">
                    <Users aria-hidden="true" className="size-4 text-primary-600" />
                    <h2 className="text-sm font-semibold text-neutral-900">
                      Passenger · Seat {id}
                    </h2>
                  </div>
                  <TextField
                    id={`passenger-${id}`}
                    label="Full name"
                    required
                    autoComplete="name"
                    value={names[id] ?? ''}
                    hint="Enter the name as shown on your ID — more fields may be added later ⏳ Q-09."
                    onChange={(event) => {
                      const value = event.target.value;
                      setNames((prev) => ({ ...prev, [id]: value }));
                      if (touched[id] === true) {
                        setErrors((prev) => ({ ...prev, [id]: validateName(value) }));
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, [id]: true }));
                      setErrors((prev) => ({
                        ...prev,
                        [id]: validateName(names[id] ?? ''),
                      }));
                    }}
                    {...(error !== undefined ? { error } : {})}
                  />
                </Card>
              </li>
            );
          })}
        </ul>

        {/* Desktop footer actions */}
        <div className="mt-6 hidden items-center justify-between gap-4 lg:flex">
          <Button variant="secondary" onClick={() => router.back()}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to seats
          </Button>
          <div className="flex items-center gap-4">
            <p className="text-sm text-neutral-600">
              Fare:{' '}
              <span className="font-bold tabular-nums text-neutral-900">
                {formatCurrency(fare.amount)}
              </span>
            </p>
            <Button type="submit" size="lg" loading={submitting}>
              {submitting ? 'Creating booking…' : 'Continue to payment'}
            </Button>
          </div>
        </div>
      </form>

      {/* Mobile action bar (UX-3 §3.5) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white p-3 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="text-sm text-neutral-600">
            Fare:{' '}
            <span className="block text-base font-bold tabular-nums text-neutral-900">
              {formatCurrency(fare.amount)}
            </span>
          </p>
          {/* type=submit outside the form: trigger submit programmatically */}
          <Button
            type="button"
            loading={submitting}
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (form !== null) form.requestSubmit();
            }}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
