import Link from 'next/link';
import { Search, Ticket, UserCheck, Wallet, ArrowRight } from 'lucide-react';
import { SearchForm } from '@/features/search/search-form';
import { Card } from '@/components/ui/card';
import { todayISO, addDaysISO, formatDateShort } from '@/lib/format';

/**
 * Home (US-001, FR-001) — UX-3 §3.1: hero with SearchBar, popular routes
 * chips (seed-driven), "How it works" steps.
 */

const POPULAR_ROUTES = [
  { origin: 'DHA', destination: 'CTG' },
  { origin: 'DHA', destination: 'SYL' },
  { origin: 'DHA', destination: 'KHL' },
  { origin: 'CTG', destination: 'SYL' },
];

const STEPS = [
  { icon: Search, title: 'Search', copy: 'Pick your route and date.' },
  { icon: Ticket, title: 'Pick seats', copy: 'Choose where you sit.' },
  { icon: Wallet, title: 'Pay (demo)', copy: 'Simulated payment — no real money.' },
  { icon: UserCheck, title: 'Show QR', copy: 'Board with your e-ticket.' },
];

export default function HomePage() {
  const date = addDaysISO(todayISO(), 7);

  return (
    <div className="pb-16">
      {/* Hero (UX-2: page hero, primary-900 gradient) */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Find your train</h1>
          <p className="mt-2 max-w-xl text-sm text-primary-100 sm:text-base">
            Search trains across Bangladesh, pick your seats, and travel with an e-ticket in your
            pocket.
          </p>
          <div className="mt-6 rounded-lg bg-white/95 p-4 shadow-3 sm:p-6">
            <SearchForm />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Popular routes */}
        <section aria-labelledby="popular-routes" className="mt-10">
          <h2 id="popular-routes" className="text-lg font-semibold text-neutral-900">
            Popular routes
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {POPULAR_ROUTES.map((route) => (
              <li key={`${route.origin}-${route.destination}`}>
                <Link
                  href={`/search?origin=${route.origin}&destination=${route.destination}&date=${date}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-800 transition-colors duration-150 ease-rail hover:border-primary-600 hover:text-primary-600"
                >
                  {route.origin} <ArrowRight aria-hidden="true" className="size-3.5" />{' '}
                  {route.destination}
                  <span className="font-normal text-neutral-600">{formatDateShort(date)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-it-works" className="mt-10">
          <h2 id="how-it-works" className="text-lg font-semibold text-neutral-900">
            How it works
          </h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <Card className="h-full">
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                    <step.icon aria-hidden="true" className="size-5" />
                  </span>
                  <p className="mt-3 flex items-center gap-2 font-semibold text-neutral-900">
                    <span aria-hidden="true" className="text-sm text-neutral-600">
                      {index + 1}.
                    </span>
                    {step.title}
                  </p>
                  <p className="mt-1 text-sm text-neutral-600">{step.copy}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        {/* Demo notice (A-01: demo disclaimer visible on home) */}
        <p className="mt-10 rounded-md border border-neutral-200 bg-white p-4 text-sm text-neutral-600">
          <strong className="font-semibold text-neutral-800">Demo project:</strong> all trains,
          seats, bookings, and payments on this site are simulated. Nothing here is a real ticket.
        </p>
      </div>
    </div>
  );
}
