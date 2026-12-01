'use client';

import type { ReactNode } from 'react';
import { LogIn } from 'lucide-react';
import type { UserPublic } from '@railway/contracts';
import { Alert, Card, Skeleton } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/button';
import { useSession } from '@/lib/session';
import { useHydrated } from '@/lib/client-store';

/**
 * Cosmetic client-side gate for /account/* (FR-038: the real enforcement is
 * server-side when the backend lands — mock data has no server). Renders a
 * skeleton until hydration so signed-in users never see a "sign in" flash,
 * then the sign-in prompt when there is no session.
 */
export function AuthGuard({ children }: { children: (user: UserPublic) => ReactNode }) {
  const { user } = useSession();
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8" aria-busy="true">
        <span className="sr-only">Loading your account…</span>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-40 w-full" />
      </div>
    );
  }

  if (user === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card className="text-center">
          <LogIn aria-hidden="true" className="mx-auto size-10 text-neutral-400" />
          <h1 className="mt-3 text-lg font-semibold text-neutral-900">Sign in required</h1>
          <p className="mt-1 text-sm text-neutral-600">
            This area shows bookings for the signed-in account. Sign in or create a free account —
            it takes a few seconds in this demo.
          </p>
          <Alert tone="info" title="Demo accounts" className="mt-4 text-left">
            customer@demo.railway, staff@demo.railway, admin@demo.railway — password{' '}
            <code className="font-mono">demo1234</code>.
          </Alert>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <LinkButton href="/login" size="lg">
              Sign in
            </LinkButton>
            <LinkButton href="/register" variant="secondary" size="lg">
              Create account
            </LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  return children(user);
}
