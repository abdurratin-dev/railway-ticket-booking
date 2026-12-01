import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginForm } from '@/features/auth/login-form';

export const metadata: Metadata = { title: 'Sign in' };

/** `useSearchParams` requires a Suspense boundary when statically rendered. */
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-md px-4 py-16" aria-busy="true">
          <span className="sr-only">Loading sign-in form…</span>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
