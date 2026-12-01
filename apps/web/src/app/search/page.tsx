import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchResults } from '@/features/search/search-results';
import { Skeleton } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Search results' };

/** Loading fallback while the client component resolves search params. */
function ResultsFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8" aria-busy="true">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="mt-3 h-8 w-72" />
      <Skeleton className="mt-6 h-11 w-56" />
      <ul className="mt-4 grid gap-3" aria-label="Searching for trains">
        {[0, 1, 2].map((index) => (
          <li key={index} className="rounded-md border border-neutral-200 bg-white p-4 sm:p-5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-4 h-10 w-full" />
            <Skeleton className="mt-4 h-11 w-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<ResultsFallback />}>
      <SearchResults />
    </Suspense>
  );
}
