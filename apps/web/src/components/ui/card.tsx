import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Card container (UX-6 §6.2): white surface, border, radius-md. */
export function Card({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article';
}) {
  return (
    <Tag className={cn('rounded-md border border-neutral-200 bg-white p-4 sm:p-6', className)}>
      {children}
    </Tag>
  );
}

export function CardTitle({
  children,
  className,
  as: Tag = 'h2',
}: {
  children: ReactNode;
  className?: string;
  as?: 'h2' | 'h3';
}) {
  return (
    <Tag className={cn('text-base font-semibold text-neutral-900 sm:text-lg', className)}>
      {children}
    </Tag>
  );
}

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary';

/** Status pill (UX-1 §1.6): -700 text on -50 tint = AA contrast (UX-8 A-12). */
const BADGE_TONES: Record<Tone, string> = {
  neutral: 'bg-neutral-100 text-neutral-800',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-700',
  info: 'bg-info-50 text-info-700',
  primary: 'bg-primary-50 text-primary-700',
};

/**
 * Status badge (UX-1 §1.6): always color **+ icon + text** — colour alone
 * never carries meaning (UX-8 A-11).
 */
export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        BADGE_TONES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** Skeleton placeholder (UX-7 §7.1) — decorative, hidden from AT. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-neutral-200', className)}
    />
  );
}

/** Inline alert (UX-6 §6.5): variant maps to tone; role set by the caller. */
export function Alert({
  tone = 'info',
  title,
  children,
  className,
  role,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  className?: string;
  role?: 'alert' | 'status';
}) {
  const tones: Record<Tone, string> = {
    neutral: 'border-neutral-200 bg-neutral-100 text-neutral-800',
    success: 'border-success-600/30 bg-success-50 text-success-700',
    warning: 'border-warning-600/30 bg-warning-50 text-warning-700',
    danger: 'border-danger-600/30 bg-danger-50 text-danger-700',
    info: 'border-info-600/30 bg-info-50 text-info-700',
    primary: 'border-primary-600/30 bg-primary-50 text-primary-700',
  };
  return (
    <div
      {...(role !== undefined ? { role } : {})}
      className={cn('rounded-md border p-4 text-sm', tones[tone], className)}
    >
      {title !== undefined && <p className="mb-1 font-semibold">{title}</p>}
      <div className="text-neutral-800">{children}</div>
    </div>
  );
}
