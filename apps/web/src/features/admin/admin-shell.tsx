'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  CalendarRange,
  CreditCard,
  Database,
  Gauge,
  LayoutList,
  Menu,
  Train,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Forbidden } from '@/features/auth/forbidden';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/card';
import { useSession } from '@/lib/session';
import { useHydrated } from '@/lib/client-store';
import { cn } from '@/lib/cn';

/**
 * Admin shell (UX-4 §4.1): role gate first (403 page for non-admins —
 * AC-026), then sidebar nav (240px desktop, drawer on mobile) with the
 * breadcrumb header. Nav entries beyond Overview are disabled placeholders —
 * the admin management features depend on the backend phase (AGENTS.md §10:
 * no scaffolding of features beyond the current phase).
 */

type AdminNavId = 'overview' | 'trains' | 'stations' | 'schedules' | 'bookings' | 'users' | 'payments' | 'seed';

interface AdminNavItem {
  id: AdminNavId;
  label: string;
  icon: LucideIcon;
  href: string;
}

const ADMIN_NAV: readonly AdminNavItem[] = [
  { id: 'overview', label: 'Overview', icon: Gauge, href: '/admin' },
  { id: 'trains', label: 'Trains', icon: Train, href: '/admin/trains' },
  { id: 'stations', label: 'Stations', icon: LayoutList, href: '/admin/stations' },
  { id: 'schedules', label: 'Schedules', icon: CalendarRange, href: '/admin/schedules' },
  { id: 'bookings', label: 'Bookings', icon: LayoutList, href: '/admin/bookings' },
  { id: 'users', label: 'Users', icon: Users, href: '/admin/users' },
  { id: 'payments', label: 'Payments', icon: CreditCard, href: '/admin/payments' },
  { id: 'seed', label: 'Seed data', icon: Database, href: '/admin/seed' },
];

function NavList({
  activeId,
  onNavigate,
}: {
  activeId: AdminNavId;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin sections" className="flex flex-col gap-1">
      {ADMIN_NAV.map((item) => {
        const active = item.id === activeId;
        if (active) {
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current="page"
              {...(onNavigate !== undefined ? { onClick: onNavigate } : {})}
              className={cn(
                'flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm font-semibold transition-colors duration-150 ease-rail',
                'bg-primary-100 text-primary-700',
              )}
            >
              <item.icon aria-hidden="true" className="size-4" />
              {item.label}
            </Link>
          );
        }
        return (
          <span
            key={item.id}
            aria-disabled="true"
            title="Later phase — this section needs the backend (AGENTS.md §10)"
            className={cn(
              'flex min-h-11 cursor-not-allowed items-center gap-2.5 rounded-md px-3 text-sm',
              'text-neutral-500',
            )}
          >
            <item.icon aria-hidden="true" className="size-4" />
            {item.label}
            <span className="ml-auto rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
              Soon
            </span>
          </span>
        );
      })}
    </nav>
  );
}

export function AdminShell({
  activeId,
  breadcrumb,
  children,
}: {
  activeId: AdminNavId;
  breadcrumb: string;
  children: ReactNode;
}) {
  const { user } = useSession();
  const hydrated = useHydrated();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6" aria-busy="true">
        <span className="sr-only">Checking your access…</span>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-40 w-full" />
      </div>
    );
  }

  if (user === null || user.role !== 'admin') {
    return <Forbidden area="admin" requiredRole="admin" />;
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-md border border-neutral-200 bg-white p-3">
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            RailBook Admin
          </p>
          <NavList activeId={activeId} />
        </div>
      </aside>

      {/* Main column */}
      <div className="min-w-0">
        {/* Mobile top bar + drawer */}
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <p className="truncate text-sm text-neutral-600">
            Admin / <span className="font-semibold text-neutral-900">{breadcrumb}</span>
          </p>
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={drawerOpen}
            aria-controls="admin-drawer"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu aria-hidden="true" className="size-4" />
            Menu
          </Button>
        </div>

        {/* Desktop breadcrumb */}
        <p className="hidden text-sm text-neutral-600 lg:block">
          Admin / <span className="font-semibold text-neutral-900">{breadcrumb}</span>
        </p>

        <div className="mt-2">{children}</div>
      </div>

      {/* Drawer (mobile) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-neutral-900/40"
          />
          <div
            id="admin-drawer"
            className="absolute inset-y-0 left-0 w-64 max-w-[85vw] bg-white p-4 shadow-3"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-neutral-900">RailBook Admin</p>
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setDrawerOpen(false)}
                className="flex size-11 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <NavList activeId={activeId} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
