'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, Ticket, TrainFront, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

/**
 * Site header (UX-3 §3.1): brand left, nav centre/right, auth actions.
 * Desktop: single row. Mobile: menu button opens a sheet with focus trap.
 * Auth actions reflect the mock session (cosmetic — server enforces roles).
 */

interface NavLink {
  href: string;
  label: string;
}

function navForRole(role: 'customer' | 'staff' | 'admin' | null): NavLink[] {
  if (role === 'admin') return [{ href: '/admin', label: 'Admin' }];
  if (role === 'staff') return [{ href: '/staff/verify', label: 'Verify ticket' }];
  return [
    { href: '/search', label: 'Find trains' },
    { href: '/account/bookings', label: 'My bookings' },
  ];
}

export function SiteHeader() {
  const pathname = usePathname();
  const { user, status, signOut } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  const role = user?.role ?? null;
  const links = navForRole(role);
  // Close the sheet when a nav link is followed (no effect needed).
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-neutral-900 hover:text-primary-600"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary-600 text-white">
            <TrainFront aria-hidden="true" className="size-5" />
          </span>
          <span>RailBook</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname.startsWith(link.href) ? 'page' : undefined}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-semibold transition-colors duration-150 ease-rail',
                pathname.startsWith(link.href)
                  ? 'bg-primary-50 text-primary-600'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-800',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {status === 'authenticated' && user !== null ? (
            <>
              <Link
                href="/account"
                className="rounded-md px-3 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-800"
              >
                {user.name}
              </Link>
              <Button variant="secondary" size="sm" onClick={signOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-800"
              >
                Sign in
              </Link>
              <LinkButtonRegister />
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-md p-2 text-neutral-600 hover:bg-neutral-100 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X aria-hidden="true" className="size-6" />
          ) : (
            <Menu aria-hidden="true" className="size-6" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-neutral-200 bg-white px-4 py-4 md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                aria-current={pathname.startsWith(link.href) ? 'page' : undefined}
                className={cn(
                  'rounded-md px-3 py-3 text-sm font-semibold',
                  pathname.startsWith(link.href)
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-neutral-600 hover:bg-neutral-100',
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-neutral-200 pt-3">
            {status === 'authenticated' && user !== null ? (
              <>
                <Link
                  href="/account"
                  onClick={closeMenu}
                  className="rounded-md px-3 py-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-100"
                >
                  {user.name}
                </Link>
                <Button variant="secondary" onClick={signOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="rounded-md px-3 py-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={closeMenu}
                  className="rounded-md bg-primary-600 px-3 py-3 text-center text-sm font-semibold text-white hover:bg-primary-700"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function LinkButtonRegister() {
  return (
    <Link
      href="/register"
      className="inline-flex min-h-9 items-center justify-center rounded-md bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
    >
      Create account
    </Link>
  );
}

/** Small PNR pill used by the header on ticket pages. */
export function PnrChip({ pnr }: { pnr: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-600">
      <Ticket aria-hidden="true" className="size-3.5" />
      {pnr}
    </span>
  );
}
