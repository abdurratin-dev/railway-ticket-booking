import { APP_NAME } from '@/lib/app-config';

/**
 * Placeholder home page — scaffolding only.
 * Feature UI (search hero, results) arrives in Phase 1 per docs/01-requirements/07-mvp-scope.md.
 */
export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-3xl font-bold text-neutral-900">{APP_NAME}</h1>
      <p className="mt-4 max-w-prose text-neutral-600">
        Scaffolding is complete. Search, booking, tickets and staff verification arrive in the
        following development phases.
      </p>
      <p className="mt-2 text-sm text-neutral-400">
        See <code className="rounded bg-neutral-100 px-1">README.md</code> and{' '}
        <code className="rounded bg-neutral-100 px-1">docs/</code> for setup and specifications.
      </p>
    </main>
  );
}
