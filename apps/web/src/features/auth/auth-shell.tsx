import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

/**
 * Centered auth card (UX-3 §3.10): 400px max, one h1, supporting links
 * under the form. Used by /login and /register for visual consistency.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-10">
      <Card className="p-6 sm:p-8">
        <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </Card>
      <p className="mt-4 text-center text-sm text-neutral-600">{footer}</p>
    </div>
  );
}
