'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Printer, RefreshCw, Ticket as TicketIcon } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Booking, Ticket } from '@railway/contracts';
import { BOOKING_STEPS } from './booking-steps';
import { CancelDialog } from './cancel-dialog';
import { Stepper } from '@/components/ui/stepper';
import { StatusPill } from '@/components/ui/status-pill';
import { Alert, Badge } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { useBookingFlow } from '@/lib/booking-flow';
import { useToast } from '@/lib/providers/toast-provider';
import { ApiError, getBooking, getTicket } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { formatCurrency, formatDate, formatDateTime, formatTime } from '@/lib/format';
import { stationLabel } from '@/lib/mock/data';

/**
 * e-ticket / booking detail (US-009/010, AC-018–021): print-friendly card,
 * QR payload from the ticket endpoint (⏳ Q-14), status pill reflecting live
 * booking state, cancel action opening the refund-estimate dialog (§3.9).
 */

type LoadState =
  | { phase: 'loading'; key: string }
  | { phase: 'error'; key: string; message: string }
  | { phase: 'ready'; key: string; booking: Booking; ticket: Ticket | null };

export function ETicket({ pnr }: { pnr: string }) {
  const { toast } = useToast();
  const { pnr: flowPnr } = useBookingFlow();
  const [raw, setRaw] = useState<LoadState>({ phase: 'loading', key: '' });
  const [cancelOpen, setCancelOpen] = useState(false);

  const load = useCallback(() => {
    getBooking(pnr).then(
      (booking) => {
        if (booking.status !== 'confirmed') {
          setRaw({ phase: 'ready', key: pnr, booking, ticket: null });
          return;
        }
        getTicket(pnr).then(
          (ticket) => setRaw({ phase: 'ready', key: pnr, booking, ticket }),
          () =>
            // Ticket projection not ready — the booking itself is confirmed,
            // so render without the QR rather than failing the page.
            setRaw({ phase: 'ready', key: pnr, booking, ticket: null }),
        );
      },
      (error: unknown) =>
        setRaw({
          phase: 'error',
          key: pnr,
          message:
            error instanceof ApiError
              ? errorCopy(error.code)
              : 'Something went wrong. Please try again.',
        }),
    );
  }, [pnr]);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setRaw({ phase: 'loading', key: pnr });
    load();
  };

  const state: LoadState = raw.key === pnr ? raw : { phase: 'loading', key: pnr };

  if (state.phase === 'error') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Alert tone="danger" title="Booking not found" role="alert">
          <p>{state.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={retry}>
              <RefreshCw aria-hidden="true" className="size-4" />
              Try again
            </Button>
            <LinkButton href="/" variant="secondary">
              Search trains
            </LinkButton>
          </div>
        </Alert>
      </div>
    );
  }

  if (state.phase === 'loading') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8" aria-busy="true">
        <div className="h-5 w-40">
          <span className="sr-only">Loading booking…</span>
        </div>
        <div className="mt-4 rounded-md border border-neutral-200 bg-white p-4 sm:p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-64 rounded-md bg-neutral-200" />
            <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
              <div className="size-40 rounded-md bg-neutral-200" />
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded-md bg-neutral-200" />
                <div className="h-4 w-1/2 rounded-md bg-neutral-200" />
                <div className="h-4 w-2/3 rounded-md bg-neutral-200" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { booking, ticket } = state;
  const qrPayload = ticket?.qr.payload ?? `RAILBOOK:${booking.pnr}`;
  const isDemoPayment = booking.payment?.method === 'simulated_cash';

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 pb-16 sm:px-6 sm:py-8">
      <LinkButton href="/account/bookings" variant="ghost" size="sm" className="no-print -ml-3">
        <ArrowLeft aria-hidden="true" className="size-4" />
        My bookings
      </LinkButton>

      <div className="mt-2">
        <h1 className="flex flex-wrap items-center gap-3 text-xl font-bold text-neutral-900 sm:text-2xl">
          <TicketIcon aria-hidden="true" className="size-6 text-primary-600" />
          Booking {booking.pnr}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusPill status={booking.status} />
          {isDemoPayment && <Badge tone="info">DEMO payment</Badge>}
        </div>
      </div>

      <Stepper steps={BOOKING_STEPS} currentId="ticket" className="mt-5" />

      {booking.status === 'confirmed' && (
        <Alert tone="success" title="Booking confirmed" className="mt-5">
          Show the QR code below when boarding. Have a photo ID ready for the passenger on each
          seat.
        </Alert>
      )}

      {booking.status === 'pending' && (
        <Alert tone="warning" title="Payment still due" role="status" className="mt-5">
          <p>Your seats are held while payment is pending.</p>
          <div className="mt-3">
            {flowPnr === booking.pnr ? (
              <LinkButton href="/bookings/summary" size="sm">
                Complete payment
              </LinkButton>
            ) : (
              <LinkButton href="/account/bookings" size="sm" variant="secondary">
                View my bookings
              </LinkButton>
            )}
          </div>
        </Alert>
      )}

      {booking.status === 'cancelled' && (
        <Alert tone="danger" title="This booking was cancelled" role="status" className="mt-5">
          {booking.cancellation?.refundAmount !== undefined ? (
            <p>
              Refund of{' '}
              <strong className="tabular-nums">
                {formatCurrency(booking.cancellation.refundAmount.amount)}
              </strong>{' '}
              recorded on {formatDateTime(booking.cancellation.cancelledAt)}.
            </p>
          ) : (
            <p>Released — the seats are available for other customers again.</p>
          )}
        </Alert>
      )}

      {/* E-ticket card (print target — actions/nav carry .no-print) */}
      <article className="mt-5 rounded-md border border-neutral-200 bg-white p-4 shadow-1 sm:p-6 print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-600">PNR</p>
            <p className="font-mono text-2xl font-bold tracking-wider text-neutral-900">
              {booking.pnr}
            </p>
          </div>
          <div className="text-right text-sm text-neutral-600">
            <p>
              Train{' '}
              <span className="font-semibold tabular-nums text-neutral-800">
                {booking.train.number}
              </span>{' '}
              · {booking.train.name}
            </p>
            <p>{formatDate(booking.journey.date)}</p>
          </div>
        </header>

        <div className="grid gap-6 pt-4 sm:grid-cols-[160px_1fr]">
          <div className="flex flex-col items-center gap-2">
            <div className="rounded-md border border-neutral-200 bg-white p-2 print:border-neutral-400">
              <QRCodeSVG
                value={qrPayload}
                size={144}
                marginSize={2}
                aria-label={`QR code for booking ${booking.pnr}`}
              />
            </div>
            <p className="text-center text-xs text-neutral-600">
              Scan at boarding (payload ⏳ Q-14)
            </p>
          </div>

          <div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">From</dt>
                <dd className="text-right text-neutral-800">
                  {stationLabel(booking.journey.origin)} ·{' '}
                  <span className="tabular-nums">{formatTime(booking.journey.departureTime)}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">To</dt>
                <dd className="text-right text-neutral-800">
                  {stationLabel(booking.journey.destination)} ·{' '}
                  <span className="tabular-nums">{formatTime(booking.journey.arrivalTime)}</span>
                  {booking.journey.dayOffset > 0 && (
                    <span className="ml-1 text-warning-700">+{booking.journey.dayOffset} day</span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Seats</dt>
                <dd className="text-right text-neutral-800">
                  {booking.seats.map((seat) => `${seat.coachCode}-${seat.seat}`).join(', ')}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Total paid</dt>
                <dd className="font-bold tabular-nums text-neutral-900">
                  {formatCurrency(booking.fare.amount)}
                </dd>
              </div>
            </dl>

            <h2 className="mt-4 text-sm font-semibold text-neutral-900">Passengers</h2>
            <ul className="mt-1 space-y-1 text-sm text-neutral-800">
              {booking.passengers.map((passenger) => (
                <li
                  key={`${passenger.coachCode}-${passenger.seat}`}
                  className="flex justify-between gap-3"
                >
                  <span>{passenger.name}</span>
                  <span className="tabular-nums text-neutral-600">
                    {passenger.coachCode}-{passenger.seat}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>

      {/* Actions (hidden when printing) */}
      <div className="no-print mt-5 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer aria-hidden="true" className="size-4" />
          Print ticket
        </Button>
        {booking.status === 'confirmed' && (
          <Button variant="danger" onClick={() => setCancelOpen(true)}>
            Cancel booking
          </Button>
        )}
      </div>

      {cancelOpen && (
        <CancelDialog
          pnr={booking.pnr}
          onClose={() => setCancelOpen(false)}
          onCancelled={({ refundAmount }) => {
            setCancelOpen(false);
            toast({
              variant: 'success',
              message: `Booking ${booking.pnr} cancelled — refund ${formatCurrency(refundAmount)} recorded.`,
            });
            setRaw({ phase: 'loading', key: pnr });
            load();
          }}
        />
      )}
    </div>
  );
}
