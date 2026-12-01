import { Suspense } from 'react';
import type { Metadata } from 'next';
import { TrainDetails } from '@/features/search/train-details';
import { Skeleton } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Train details' };

function DetailsFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8" aria-busy="true">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-3 h-8 w-64" />
      <div className="mt-6 rounded-md border border-neutral-200 bg-white p-6">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="mt-4 h-24 w-full" />
      </div>
    </div>
  );
}

export default async function TrainPage({
  params,
}: {
  params: Promise<{ trainId: string }>;
}) {
  const { trainId } = await params;
  return (
    <Suspense fallback={<DetailsFallback />}>
      <TrainDetails trainId={trainId} />
    </Suspense>
  );
}
