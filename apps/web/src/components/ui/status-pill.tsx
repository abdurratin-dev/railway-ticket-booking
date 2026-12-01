import { BadgeCheck, Ban, Clock3, RefreshCw, XCircle, type LucideIcon } from 'lucide-react';
import type { BookingStatus } from '@railway/contracts';
import { Badge } from './card';
import { cn } from '@/lib/cn';

/**
 * Booking status pill (UX-1 §1.6): colour **+ icon + text**, never colour
 * alone. Tone mapping mirrors the booking state machine (ARC-4 §4.1).
 */

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface StatusStyle {
  tone: Tone;
  icon: LucideIcon;
  label: string;
}

const STATUS_STYLES: Record<BookingStatus, StatusStyle> = {
  pending: { tone: 'warning', icon: Clock3, label: 'Awaiting payment' },
  confirming: { tone: 'info', icon: RefreshCw, label: 'Confirming payment' },
  confirmed: { tone: 'success', icon: BadgeCheck, label: 'Confirmed' },
  failed: { tone: 'danger', icon: XCircle, label: 'Failed' },
  expired: { tone: 'neutral', icon: Ban, label: 'Expired' },
  cancelled: { tone: 'danger', icon: Ban, label: 'Cancelled' },
};

export function StatusPill({ status, className }: { status: BookingStatus; className?: string }) {
  const style = STATUS_STYLES[status];
  const Icon = style.icon;
  return (
    <Badge
      tone={style.tone}
      icon={<Icon aria-hidden="true" className="size-3.5" />}
      className={cn(className)}
    >
      {style.label}
    </Badge>
  );
}
