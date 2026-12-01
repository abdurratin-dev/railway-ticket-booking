'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/lib/providers/toast-provider';

/**
 * Client-side provider stack for the app shell. Session and booking-flow
 * state live in external stores (`lib/session.ts`, `lib/booking-flow.ts`),
 * so only toasts need a context provider.
 */
export function Providers({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
