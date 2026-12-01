import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';
import { Alert, Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/button';

/**
 * Shown when a booking-flow page is visited without the state it needs
 * (direct URL, expired tab, or a flow finished) — UX-7 §7.4 "empty session".
 */
export function FlowEmpty({ title, message }: { title: string; message: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Card className="text-center">
        <SearchX aria-hidden="true" className="mx-auto size-10 text-neutral-400" />
        <h1 className="mt-3 text-lg font-semibold text-neutral-900">{title}</h1>
        <p className="mt-1 text-sm text-neutral-600">{message}</p>
        <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
          <LinkButton href="/">Search trains</LinkButton>
        </div>
      </Card>
    </div>
  );
}

/** Inline warning for a flow that is out of step (e.g. no seats selected). */
export function FlowWarning({ children }: { children: ReactNode }) {
  return (
    <Alert tone="warning" title="Before you continue" className="mt-4">
      {children}
    </Alert>
  );
}
