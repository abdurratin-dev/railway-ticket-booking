'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import type { AvailabilityCoach, SeatRef, SeatStatus } from '@railway/contracts';
import { Tabs } from '@/components/ui/tabs';

/**
 * Seat selector (UX-2 "Seat selector", US-004/005): coach tabs + 44px seat
 * buttons + always-visible legend (AC-006/007). Status is never colour-only:
 * every button carries its state in `aria-label` and the legend maps each
 * swatch to a word (UX-8 A-11).
 */

const STATUS_LABEL: Record<SeatStatus, string> = {
  available: 'available',
  held: 'held',
  booked: 'booked',
  out_of_service: 'out of service',
};

const STATUS_CLASSES: Record<SeatStatus, string> = {
  available: 'border-success-500 bg-white text-neutral-800 hover:border-primary-600 hover:bg-primary-50',
  held: 'border-warning-500 bg-warning-50 text-warning-700',
  booked: 'border-neutral-400 bg-neutral-200 text-neutral-600',
  out_of_service: 'border-neutral-400 bg-seat text-neutral-800',
};

const SELECTED_CLASSES = 'border-primary-600 bg-primary-600 text-white hover:bg-primary-700';

const LEGEND: Array<{ status: SeatStatus; swatch: string; label: string }> = [
  { status: 'available', swatch: 'border-success-500 bg-white', label: 'Free' },
  { status: 'available', swatch: 'border-primary-600 bg-primary-600', label: 'Selected' },
  { status: 'held', swatch: 'border-warning-500 bg-warning-50', label: 'Held' },
  { status: 'booked', swatch: 'border-neutral-400 bg-neutral-200', label: 'Booked' },
  { status: 'out_of_service', swatch: 'border-neutral-400 bg-seat', label: 'Unavailable' },
];

function seatKey(seat: SeatRef): string {
  return `${seat.coachCode}-${seat.seat}`;
}

export function SeatMap({
  coaches,
  selected,
  maxSeats,
  onToggle,
  coachClassLabel,
}: {
  coaches: AvailabilityCoach[];
  selected: ReadonlyArray<SeatRef>;
  maxSeats: number;
  onToggle: (seat: SeatRef) => void;
  coachClassLabel: (coachCode: string) => string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const active =
    coaches.find((coach) => coach.coachCode === activeId) ?? coaches[0];
  const selectedKeys = new Set(selected.map(seatKey));

  if (active === undefined) return null;

  const items = coaches.map((coach) => ({
    id: coach.coachCode,
    label: `Coach ${coach.coachCode}`,
  }));

  return (
    <div>
      <Tabs items={items} activeId={active.coachCode} onChange={setActiveId} ariaLabel="Coaches">
        <p className="mb-3 text-sm text-neutral-600">
          {active.coachCode} · {coachClassLabel(active.coachCode)} ·{' '}
          {active.seats.length} seats
        </p>

        <ul className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-8">
          {active.seats.map((seat) => {
            const ref: SeatRef = { coachCode: active.coachCode, seat: seat.seat };
            const isSelected = selectedKeys.has(seatKey(ref));
            const isSelectable = seat.status === 'available';
            // A seat claimed after selection (AC-008 race) stays clickable so
            // the traveller can drop it from the order.
            const isInteractive = isSelectable || isSelected;
            const justTaken = isSelected && !isSelectable;
            const description = isSelected
              ? justTaken
                ? 'selected — no longer available, deselect it'
                : 'selected'
              : STATUS_LABEL[seat.status];

            return (
              <li key={seat.seat}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-disabled={!isInteractive}
                  aria-label={`Seat ${seat.seat}, coach ${active.coachCode}, ${description}`}
                  onClick={() => {
                    if (isInteractive) onToggle(ref);
                  }}
                  className={cn(
                    'flex size-11 items-center justify-center rounded-md border-2 text-sm font-semibold tabular-nums transition-colors duration-150 ease-rail',
                    isSelected
                      ? cn(SELECTED_CLASSES, justTaken && 'border-danger-500 bg-danger-600')
                      : STATUS_CLASSES[seat.status],
                    isInteractive
                      ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600'
                      : 'cursor-not-allowed',
                  )}
                >
                  {seat.seat}
                </button>
              </li>
            );
          })}
        </ul>
      </Tabs>

      {/* Counter */}
      <p className="mt-4 text-sm font-semibold text-neutral-800" aria-live="polite">
        {selected.length} of {maxSeats} seats selected
      </p>

      {/* Legend — swatches mirror the button styles above */}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral-600">
        {LEGEND.map((entry) => (
          <li key={entry.label} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn('inline-block size-4 rounded-sm border-2', entry.swatch)}
            />
            {entry.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
