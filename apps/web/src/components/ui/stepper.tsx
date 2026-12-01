import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Booking stepper (UX-3 §3.2): Search → Seats → Passengers → Payment →
 * Ticket. Current step marked with `aria-current="step"`; completed steps
 * show a check (status = colour + icon + text, UX-8 A-11).
 */

export interface StepItem {
  id: string;
  label: string;
}

export function Stepper({
  steps,
  currentId,
  className,
}: {
  steps: StepItem[];
  currentId: string;
  className?: string;
}) {
  const currentIndex = steps.findIndex((step) => step.id === currentId);

  return (
    <nav aria-label="Booking progress" className={cn('no-print', className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs sm:gap-x-3 sm:text-sm">
        {steps.map((step, index) => {
          const state =
            index < currentIndex ? 'complete' : index === currentIndex ? 'current' : 'upcoming';
          return (
            <li
              key={step.id}
              aria-current={state === 'current' ? 'step' : undefined}
              className="flex items-center gap-2"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-[11px] font-bold sm:size-7',
                  state === 'complete' && 'bg-success-600 text-white',
                  state === 'current' && 'bg-primary-600 text-white',
                  state === 'upcoming' && 'bg-neutral-200 text-neutral-600',
                )}
              >
                {state === 'complete' ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  'font-semibold',
                  state === 'current' && 'text-primary-600',
                  state === 'complete' && 'text-success-600',
                  state === 'upcoming' && 'text-neutral-600',
                )}
              >
                {step.label}
                <span className="sr-only">
                  {state === 'complete'
                    ? ' (completed)'
                    : state === 'current'
                      ? ' (current step)'
                      : ' (not started)'}
                </span>
              </span>
              {index < steps.length - 1 && (
                <span aria-hidden="true" className="mx-1 h-px w-4 bg-neutral-200 sm:w-8" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
