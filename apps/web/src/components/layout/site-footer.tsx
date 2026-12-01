import Link from 'next/link';
import { TrainFront } from 'lucide-react';

/**
 * Site footer (UX-3 §3.1): links + demo disclaimer — mock data only, no
 * real payments (transparency requirement from the demo scope).
 */
export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="flex items-center gap-2 font-semibold text-neutral-900">
              <span className="flex size-7 items-center justify-center rounded-md bg-primary-600 text-white">
                <TrainFront aria-hidden="true" className="size-4" />
              </span>
              RailBook
            </p>
            <p className="mt-2 max-w-sm text-xs text-neutral-600">
              Railway ticket booking demo. All trains, seats, and bookings are simulated — no
              real tickets are issued and no real payments are taken.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/" className="font-semibold text-neutral-600 hover:text-primary-600">
              Home
            </Link>
            <Link href="/search" className="font-semibold text-neutral-600 hover:text-primary-600">
              Find trains
            </Link>
            <Link
              href="/account/bookings"
              className="font-semibold text-neutral-600 hover:text-primary-600"
            >
              My bookings
            </Link>
            <Link
              href="/staff/verify"
              className="font-semibold text-neutral-600 hover:text-primary-600"
            >
              Staff verification
            </Link>
          </nav>
        </div>
        <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-400">
          © {new Date().getFullYear()} RailBook demo · Payments simulated (SSLCOMMERZ sandbox
          planned ⏳)
        </p>
      </div>
    </footer>
  );
}
