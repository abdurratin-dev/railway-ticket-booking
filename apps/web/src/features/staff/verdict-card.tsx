'use client';

import { AlertTriangle, CheckCircle2, MapPinOff, XCircle, type LucideIcon } from 'lucide-react';
import type { VerificationResult, VerificationVerdict } from '@railway/contracts';
import { stationLabel } from '@/lib/mock/data';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/cn';

/**
 * Verdict result card (UX-5 §5.3): full-bleed banner with **icon + word +
 * colour** (never colour alone), trip and passenger details below, announced
 * assertively for screen readers. The message copy comes from the API layer
 * (verdict matrix UX-5 §5.3) — the UI never invents it.
 */

interface VerdictMeta {
  word: string;
  icon: LucideIcon;
  banner: string;
}

const VERDICT_META: Record<VerificationVerdict, VerdictMeta> = {
  VALID: { word: 'VALID', icon: CheckCircle2, banner: 'bg-success-600' },
  CANCELLED: { word: 'CANCELLED', icon: XCircle, banner: 'bg-danger-600' },
  NOT_CONFIRMED: { word: 'NOT CONFIRMED', icon: AlertTriangle, banner: 'bg-warning-600' },
  TRIP_MISMATCH: { word: 'DIFFERENT TRIP', icon: MapPinOff, banner: 'bg-info-600' },
  INVALID: { word: 'INVALID', icon: XCircle, banner: 'bg-danger-600' },
};

function localTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function VerdictCard({
  result,
  onScanNext,
}: {
  result: VerificationResult;
  onScanNext: () => void;
}) {
  const meta = VERDICT_META[result.verdict];
  const Icon = meta.icon;
  const alarm = result.verdict === 'CANCELLED' || result.verdict === 'INVALID';

  return (
    <section
      aria-live="assertive"
      aria-label={`Ticket ${meta.word}. ${result.message}`}
      className="overflow-hidden rounded-md border border-neutral-200 bg-white shadow-2"
    >
      {/* Banner — full-bleed: icon + 24px word + PNR + time */}
      <div
        className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 p-4 text-white', meta.banner)}
      >
        <Icon aria-hidden="true" className="size-7 shrink-0" />
        <p className="text-2xl font-black tracking-wide">{meta.word}</p>
        <p className="ml-auto font-mono text-lg font-bold tracking-wider">{result.pnr}</p>
        <p className="w-full text-sm font-medium text-white/90">
          Checked {localTime(result.checkedAt)}
          {alarm && ' · Do not accept this ticket'}
        </p>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <p
          className={cn('text-base font-semibold', alarm ? 'text-danger-700' : 'text-neutral-800')}
        >
          {result.message}
        </p>

        {result.trip !== null && (
          <dl className="rounded-md bg-neutral-50 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-600">Train</dt>
              <dd className="font-semibold tabular-nums text-neutral-800">
                {result.trip.trainNumber}
              </dd>
            </div>
            <div className="mt-1 flex justify-between gap-3">
              <dt className="text-neutral-600">Journey</dt>
              <dd className="text-right text-neutral-800">
                {stationLabel(result.trip.origin)} → {stationLabel(result.trip.destination)}
              </dd>
            </div>
            <div className="mt-1 flex justify-between gap-3">
              <dt className="text-neutral-600">Date</dt>
              <dd className="text-right text-neutral-800">{formatDate(result.trip.date)}</dd>
            </div>
          </dl>
        )}

        {result.passengers !== null && result.passengers.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">Passengers</h3>
            <ul className="mt-1 space-y-1 text-sm text-neutral-800">
              {result.passengers.map((passenger) => (
                <li
                  key={`${passenger.coachCode}-${passenger.seat}`}
                  className="flex justify-between gap-3"
                >
                  <span>
                    <span aria-hidden="true" className="mr-2">
                      ●
                    </span>
                    {passenger.name}
                  </span>
                  <span className="tabular-nums text-neutral-600">
                    Seat {passenger.coachCode}-{passenger.seat}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={onScanNext}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary-600 px-6 text-base font-semibold text-white transition-colors duration-150 ease-rail hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:w-auto"
        >
          <XCircle aria-hidden="true" className="size-4" />
          Check next ticket
        </button>
      </div>
    </section>
  );
}
