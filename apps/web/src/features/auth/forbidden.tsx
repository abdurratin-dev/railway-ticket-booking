'use client';

import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { Alert, Card } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { useSession } from '@/lib/session';
import type { UserRole } from '@railway/contracts';

/**
 * Full-page 403 (AC-026): non-admins never see a broken shell — they get a
 * clear, explained denial with a way out. Role gating is cosmetic until the
 * backend enforces it server-side (FR-038, ⏳ Q-02/D5).
 */
export function Forbidden({
  area,
  requiredRole,
}: {
  area: string;
  requiredRole: UserRole;
}) {
  const { user, signOut } = useSession();
  const router = useRouter();

  const requiredLabel =
    requiredRole === 'admin' ? 'an administrator' : requiredRole === 'staff' ? 'station staff' : 'a signed-in user';

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card className="text-center">
        <ShieldAlert aria-hidden="true" className="mx-auto size-10 text-danger-600" />
        <p className="mt-3 text-4xl font-black text-danger-600" aria-hidden="true">
          403
        </p>
        <h1 className="mt-1 text-lg font-semibold text-neutral-900">You do not have access</h1>
        <p className="mt-1 text-sm text-neutral-600">
          The {area} area is for {requiredLabel}
          {user !== null ? ` — you are signed in as ${user.email} (${user.role}).` : '.'}
        </p>

        <Alert tone="info" title="Demo sign-in" className="mt-4 text-left">
          {requiredRole === 'admin' ? (
            <>
              admin@demo.railway
            </>
          ) : (
            <>
              staff@demo.railway
            </>
          )}{' '}
          — password <code className="font-mono">demo1234</code>.
        </Alert>

        <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
          <LinkButton href="/" variant="secondary">
            Go home
          </LinkButton>
          {user === null ? (
            <LinkButton href="/login">Sign in</LinkButton>
          ) : (
            <Button
              onClick={() => {
                signOut();
                router.push('/login');
              }}
            >
              Sign out & switch account
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
