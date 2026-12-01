'use client';

import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCountdown } from '@/lib/format';

/**
 * Seat hold countdown (UX-2 "Hold countdown", FR-010): counts down from the
 * availability payload and fires `onExpire` once when it reaches zero.
 * No live region — ticking every second would spam screen readers (UX-8 A-21);
 * expiry is announced by the parent's toast instead.
 *
 * Remount via `key` when the hold restarts (fresh availability load).
 */
export function HoldCountdown({
  seconds,
  onExpire,
  className,
}: {
  seconds: number;
  onExpire?: () => void;
  className?: string;
}) {
  const [left, setLeft] = useState(seconds);
  const onExpireRef = useRef<() => void>(() => {});
  const fired = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire ?? (() => {});
  }, [onExpire]);

  useEffect(() => {
    const timer = setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  // Expire asynchronously (macrotask) so no state update fires synchronously
  // inside the effect body (react-hooks/set-state-in-effect).
  useEffect(() => {
    if (left > 0 || fired.current) return;
    fired.current = true;
    const notify = setTimeout(() => onExpireRef.current(), 0);
    return () => clearTimeout(notify);
  }, [left]);

  const ratio = seconds > 0 ? Math.min(1, left / seconds) : 0;
  const urgent = left <= 60;

  return (
    <div className={cn('rounded-md bg-warning-50 p-3', className)}>
      <p
        className={cn(
          'flex items-center gap-2 text-sm font-semibold',
          urgent ? 'text-danger-700' : 'text-warning-700',
        )}
      >
        <Timer aria-hidden="true" className="size-4" />
        Seats held · {formatCountdown(left)} left
      </p>
      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-warning-500/20">
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-1000 ease-linear',
            urgent ? 'bg-danger-500' : 'bg-warning-500',
          )}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
    </div>
  );
}
