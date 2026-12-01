import type { SeatRef } from '@railway/contracts';
import { formatCurrency } from '@/lib/format';
import { estimateFare, fareLineItems } from '@/lib/mock/fare';
import { cn } from '@/lib/cn';

/**
 * Fare summary (UX-2 "Fare summary"): server-style line items + total.
 * Amounts come from the same mock fare module the booking "server" uses so
 * the UI and the booking total can never disagree (BR-018 when backend lands).
 */
export function FareSummary({
  trainId,
  seats,
  className,
  compact = false,
}: {
  trainId: string;
  seats: ReadonlyArray<SeatRef>;
  className?: string;
  compact?: boolean;
}) {
  const items = fareLineItems(trainId, seats);
  const fare = estimateFare(trainId, seats);

  return (
    <div className={cn('rounded-md border border-neutral-200 bg-neutral-50 p-4', className)}>
      <h3 className="text-sm font-semibold text-neutral-800">Fare summary</h3>
      <ul className="mt-2 space-y-1 text-sm text-neutral-600">
        {items.map((item) => (
          <li key={item.label} className="flex justify-between gap-4">
            <span>
              {item.quantity} × {item.label} @ {formatCurrency(item.unitAmount)}
            </span>
            <span className="tabular-nums text-neutral-800">
              {formatCurrency(item.total)}
            </span>
          </li>
        ))}
        {items.length === 0 && <li>No seats selected yet</li>}
      </ul>
      <p className="mt-3 flex items-baseline justify-between gap-4 border-t border-neutral-200 pt-3">
        <span className="text-sm font-semibold text-neutral-800">Total</span>
        <span
          className={cn(
            'font-bold tabular-nums text-neutral-900',
            compact ? 'text-base' : 'text-lg',
          )}
        >
          {formatCurrency(fare.amount)}
        </span>
      </p>
      <p className="mt-2 text-xs text-neutral-600">
        Fare is locked once the booking is created (BR-008). Provisional pricing ⏳ Q-13.
      </p>
    </div>
  );
}
