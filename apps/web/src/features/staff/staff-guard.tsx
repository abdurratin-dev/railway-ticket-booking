'use client';

import type { ReactNode } from 'react';
import { Forbidden } from '@/features/auth/forbidden';
import { Skeleton } from '@/components/ui/card';
import { useSession } from '@/lib/session';
import { useHydrated } from '@/lib/client-store';

/**
 * Cosmetic role gate for /staff/* — staff **or** admin may verify tickets
 * (permission scope ⏳ Q-02). Real enforcement arrives with the backend
 * (FR-038); until then this is presentation only, never a security control.
 */
export function StaffGuard({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6" aria-busy="true">
        <span className="sr-only">Checking your access…</span>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-4 h-64 w-full" />
      </div>
    );
  }

  if (user === null || (user.role !== 'staff' && user.role !== 'admin')) {
    return <Forbidden area="staff verification" requiredRole="staff" />;
  }

  return children;
}
