'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { loginSchema, fieldErrors } from '@railway/contracts';
import { AuthShell } from './auth-shell';
import { Alert } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { useSession } from '@/lib/session';
import { useHydrated } from '@/lib/client-store';
import { ApiError } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';
import { DEMO_ACCOUNTS } from '@/lib/mock/data';
import { cn } from '@/lib/cn';

/**
 * Sign-in form (UX-3 §3.10, FR-037/038): Zod-validated email + password,
 * uniform 401 copy (no account enumeration — API-2), demo accounts offered
 * inline because this demo has no real backend. ⏳ D4/Q-03 still open.
 */

/** Only same-site paths are accepted as post-login targets (no open redirect). */
function safeNextTarget(raw: string | null): string {
  if (raw !== null && raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) {
    return raw;
  }
  return '/account';
}

type FieldKey = 'email' | 'password';
type Values = Record<FieldKey, string>;
type Errors = Record<FieldKey, string | undefined>;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, signIn, signOut } = useSession();
  const hydrated = useHydrated();

  const [values, setValues] = useState<Values>({ email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({ email: undefined, password: undefined });
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const validate = (candidate: Values): Errors => {
    const result = loginSchema.safeParse(candidate);
    if (result.success) return { email: undefined, password: undefined };
    const found = fieldErrors(result.error.issues);
    return { email: found.email, password: found.password };
  };

  const showError = (field: FieldKey): string | undefined =>
    touched[field] === true ? errors[field] : undefined;

  const update = (field: FieldKey, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field] === true) setErrors(validate(next));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setTouched({ email: true, password: true });
    setErrors(found);

    const firstInvalid = (['email', 'password'] as const).find((key) => found[key] !== undefined);
    if (firstInvalid !== undefined) {
      document.getElementById(`login-${firstInvalid}`)?.focus();
      return;
    }

    setFormError(null);
    setSubmitting(true);
    signIn(values.email, values.password).then(
      () => {
        setSubmitting(false);
        router.push(safeNextTarget(searchParams.get('next')));
      },
      (error: unknown) => {
        setSubmitting(false);
        setFormError(
          error instanceof ApiError
            ? errorCopy(error.code)
            : 'Something went wrong. Please try again.',
        );
      },
    );
  };

  // Signed in already — offer the account page instead of a second form.
  if (hydrated && user !== null) {
    return (
      <AuthShell
        title="You are signed in"
        subtitle={`Signed in as ${user.email}.`}
        footer={
          <>
            Not you?{' '}
            <button
              type="button"
              className="font-semibold text-primary-600 hover:text-primary-700"
              onClick={signOut}
            >
              Sign out
            </button>
          </>
        }
      >
        <LinkButton href="/account" size="lg" className="w-full">
          Go to your account
        </LinkButton>
      </AuthShell>
    );
  }

  const emailError = showError('email');
  const passwordError = showError('password');

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your bookings and tickets."
      footer={
        <>
          New here?{' '}
          <LinkButton href="/register" variant="ghost" size="sm">
            Create an account
          </LinkButton>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError !== null && (
          <Alert tone="danger" title="Sign-in failed" role="alert">
            {formError}
          </Alert>
        )}

        <TextField
          id="login-email"
          label="Email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, email: true }));
            setErrors(validate(values));
          }}
          {...(emailError !== undefined ? { error: emailError } : {})}
        />

        <TextField
          id="login-password"
          label="Password"
          type={visible ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, password: true }));
            setErrors(validate(values));
          }}
          {...(passwordError !== undefined ? { error: passwordError } : {})}
          trailing={
            <button
              type="button"
              onClick={() => setVisible((prev) => !prev)}
              aria-pressed={visible}
              aria-label={visible ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-600 transition-colors duration-150 ease-rail hover:text-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600"
            >
              {visible ? (
                <EyeOff aria-hidden="true" className="size-4" />
              ) : (
                <Eye aria-hidden="true" className="size-4" />
              )}
            </button>
          }
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {/* Demo accounts (mock auth — API-2 arrives with the backend phase) */}
      <div className="mt-6 rounded-md border border-neutral-200 bg-neutral-50 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-600">
          <KeyRound aria-hidden="true" className="size-3.5" />
          Demo accounts · password demo1234
        </p>
        <ul className="mt-2 space-y-1.5">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                onClick={() => {
                  setValues({ email: account.email, password: account.password });
                  setTouched({ email: true, password: true });
                  setErrors({ email: undefined, password: undefined });
                  setFormError(null);
                }}
                className={cn(
                  'flex min-h-9 w-full items-center justify-between gap-2 rounded-md border border-neutral-200 bg-white px-3 text-left text-sm text-neutral-800 transition-colors duration-150 ease-rail',
                  'hover:border-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600',
                )}
              >
                <span className="truncate">{account.email}</span>
                <span className="text-xs font-semibold text-primary-600">Use</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </AuthShell>
  );
}
