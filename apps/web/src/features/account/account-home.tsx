'use client';

import { useRouter } from 'next/navigation';
import { CalendarDays, LogOut, Mail, Search, Ticket } from 'lucide-react';
import type { UserPublic } from '@railway/contracts';
import { AuthGuard } from './auth-guard';
import { Alert, Badge, Card } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { useSession } from '@/lib/session';
import { formatDate } from '@/lib/format';

/**
 * Customer dashboard (US-013): profile summary + quick actions. No invented
 * metrics — counts and reports belong to the admin area (⏳ Q-19) and the
 * booking list lives at /account/bookings.
 */

function RoleBadge({ role }: { role: UserPublic['role'] }) {
  if (role === 'customer') return null;
  return <Badge tone="info">{role === 'staff' ? 'Station staff' : 'Administrator'}</Badge>;
}

export function AccountHome() {
  return <AuthGuard>{(user) => <AccountHomeContent user={user} />}</AuthGuard>;
}

function AccountHomeContent({ user }: { user: UserPublic }) {
  const router = useRouter();
  const { signOut } = useSession();

  const firstName = user.name.split(' ')[0] ?? user.name;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">Here is your RailBook account.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            signOut();
            router.push('/');
          }}
        >
          <LogOut aria-hidden="true" className="size-4" />
          Sign out
        </Button>
      </div>

      <Alert tone="info" title="Demo session" className="mt-4">
        This is a demo account — sign-in state lives only in this browser. No real data is stored on
        a server.
      </Alert>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {/* Profile */}
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-neutral-900">Profile</h2>
            <RoleBadge role={user.role} />
          </div>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex items-start gap-2.5">
              <dt className="sr-only">Name</dt>
              <span className="font-semibold text-neutral-900">{user.name}</span>
            </div>
            <div className="flex items-start gap-2.5 text-neutral-600">
              <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-neutral-500" />
              <dd className="min-w-0 break-all">{user.email}</dd>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-600">
              <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
              {/* createdAt is RFC3339; formatDate takes the date-only part. */}
              <dd>Member since {formatDate(user.createdAt.slice(0, 10))}</dd>
            </div>
          </dl>
        </Card>

        {/* Quick actions */}
        <Card>
          <h2 className="text-base font-semibold text-neutral-900">Quick actions</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <LinkButton href="/" variant="secondary" className="w-full justify-start">
                <Search aria-hidden="true" className="size-4" />
                Search for trains
              </LinkButton>
            </li>
            <li>
              <LinkButton
                href="/account/bookings"
                variant="secondary"
                className="w-full justify-start"
              >
                <Ticket aria-hidden="true" className="size-4" />
                My bookings
              </LinkButton>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
