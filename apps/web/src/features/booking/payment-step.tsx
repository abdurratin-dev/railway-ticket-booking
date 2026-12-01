'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BadgeCheck, CreditCard, ShieldCheck } from 'lucide-react';
import type { PaymentMethod } from '@railway/contracts';
import { BOOKING_STEPS } from './booking-steps';
import { FlowEmpty } from './flow-empty';
import { Stepper } from '@/components/ui/stepper';
import { Alert, Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useBookingFlow } from '@/lib/booking-flow';
import { ApiError, payBooking } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { estimateFare } from '@/lib/mock/fare';
import { formatCurrency, formatDate, formatTime } from '@/lib/format';
import { stationLabel } from '@/lib/mock/data';

/**
 * Booking step 3/4 — payment (US-007/008, FR-015): radio cards with a
 * DEMO badge on simulated cash; SSLCOMMERZ shown but disabled with a
 * reason (UX-2: disabled cards explain themselves — Q-40/Q-42 pending).
 * Confirming runs POST /bookings/:pnr/pay on the already-created pending
 * booking (docs/02-architecture 4.2).
 */

export function PaymentStep() {
  const router = useRouter();
  const { flow, seats, passengers, pnr, completeFlow } = useBookingFlow();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (flow === null || pnr === null || seats.length === 0 || passengers.length === 0) {
    return (
      <FlowEmpty
        title="Nothing to pay for yet"
        message="Select seats and enter passenger details first — the order is created before payment."
      />
    );
  }

  const fare = estimateFare(flow.trip.trainId, seats);
  const total = formatCurrency(fare.amount);

  const confirm = () => {
    setError(null);
    setPaying(true);
    payBooking(pnr, 'simulated_cash').then(
      () => {
        completeFlow(pnr);
        setPaying(false);
        router.push(`/bookings/${pnr}`);
      },
      (caught: unknown) => {
        setPaying(false);
        setError(
          caught instanceof ApiError ? errorCopy(caught.code) : 'Something went wrong. Please try again.',
        );
      },
    );
  };

  const method: PaymentMethod = 'simulated_cash';

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to passengers
      </button>

      <div className="mt-2">
        <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Confirm and pay</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Booking reference{' '}
          <span className="font-mono font-bold text-neutral-800">{pnr}</span> — your seats are
          reserved while you pay.
        </p>
      </div>

      <Stepper steps={BOOKING_STEPS} currentId="pay" className="mt-5" />

      <div className="mt-6 space-y-4">
        {error !== null && (
          <Alert tone="danger" title="Payment could not be completed" role="alert">
            {error}
          </Alert>
        )}

        {/* Payment method radio cards (UX-2) */}
        <fieldset className="rounded-md border border-neutral-200 bg-white p-4 sm:p-6">
          <legend className="px-1 text-base font-semibold text-neutral-900 sm:text-lg">
            Payment method
          </legend>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-md border-2 border-primary-600 bg-primary-50 p-4 transition-colors duration-150 ease-rail">
              <input
                type="radio"
                name="payment-method"
                value={method}
                defaultChecked
                className="mt-1 size-4 accent-primary-600"
              />
              <span className="flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-neutral-900">Simulated cash</span>
                  <Badge tone="warning">DEMO</Badge>
                </span>
                <span className="mt-1 block text-sm text-neutral-600">
                  No real money is charged — your ticket is issued immediately.
                </span>
              </span>
            </label>

            <div className="flex items-start gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4 opacity-70">
              <input
                type="radio"
                name="payment-method"
                value="sslcommerz"
                disabled
                className="mt-1 size-4 accent-neutral-600"
                aria-describedby="sslcommerz-disabled-reason"
              />
              <span className="flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <CreditCard aria-hidden="true" className="size-4 text-neutral-600" />
                  <span className="font-semibold text-neutral-800">
                    Card / Mobile wallet — via SSLCOMMERZ
                  </span>
                </span>
                <span
                  id="sslcommerz-disabled-reason"
                  className="mt-1 block text-sm text-neutral-600"
                >
                  Coming soon — the SSLCOMMERZ sandbox is not configured for this demo
                  ⏳ Q-40.
                </span>
              </span>
            </div>
          </div>
        </fieldset>

        {/* Order recap */}
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-neutral-900">Your order</h2>
            <Badge tone="success" icon={<BadgeCheck aria-hidden="true" className="size-3.5" />}>
              Seats reserved
            </Badge>
          </div>

          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-600">Train</dt>
              <dd className="text-right font-semibold tabular-nums text-neutral-800">
                {flow.trip.trainNumber} · {flow.trip.trainName}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-600">Journey</dt>
              <dd className="text-right text-neutral-800">
                {stationLabel(flow.origin)} → {stationLabel(flow.destination)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-600">Departs</dt>
              <dd className="text-right text-neutral-800">
                {formatDate(flow.date)} · {formatTime(flow.trip.departureTime)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-600">Seats</dt>
              <dd className="text-right text-neutral-800">
                {seats.map((seat) => `${seat.coachCode}-${seat.seat}`).join(', ')}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-600">Passengers</dt>
              <dd className="text-right text-neutral-800">{passengers.length}</dd>
            </div>
          </dl>

          <p className="mt-3 flex items-baseline justify-between gap-4 border-t border-neutral-200 pt-3">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800">
              <ShieldCheck aria-hidden="true" className="size-4 text-success-600" />
              Total (fare locked — BR-008)
            </span>
            <span className="text-lg font-bold tabular-nums text-neutral-900">{total}</span>
          </p>
        </Card>

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button variant="secondary" onClick={() => router.back()} disabled={paying}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to passengers
          </Button>
          <Button size="lg" onClick={confirm} loading={paying}>
            {paying ? 'Confirming payment…' : `Confirm & pay ${total}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
