'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { registerSchema, fieldErrors } from '@railway/contracts';
import { AuthShell } from './auth-shell';
import { Alert } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { useSession } from '@/lib/session';
import { useHydrated } from '@/lib/client-store';
import { useToast } from '@/lib/providers/toast-provider';
import { ApiError } from '@/lib/mock/api';
import { errorCopy } from '@/lib/error-copy';

/**
 * Registration form (UX-3 §3.10): name/email/password validated with the
 * shared `registerSchema` (Zod — D6), plus a confirm field (UI-only; the
 * wire contract stays name/email/password per API-2). Duplicate email →
 * inline 409 copy, never leaking whether an account exists elsewhere.
 */

type FieldKey = 'name' | 'email' | 'password' | 'confirm';
type Values = Record<FieldKey, string>;
type Errors = Record<FieldKey, string | undefined>;

const FIELDS: readonly FieldKey[] = ['name', 'email', 'password', 'confirm'];

export function RegisterForm() {
  const router = useRouter();
  const { user, signUp } = useSession();
  const { toast } = useToast();
  const hydrated = useHydrated();

  const [values, setValues] = useState<Values>({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState<Errors>({
    name: undefined,
    email: undefined,
    password: undefined,
    confirm: undefined,
  });
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const validate = (candidate: Values): Errors => {
    const result = registerSchema.safeParse({
      name: candidate.name,
      email: candidate.email,
      password: candidate.password,
    });
    const base: Omit<Errors, 'confirm'> = result.success
      ? { name: undefined, email: undefined, password: undefined }
      : (() => {
          const found = fieldErrors(result.error.issues);
          return { name: found.name, email: found.email, password: found.password };
        })();

    const confirm =
      candidate.confirm.length === 0
        ? 'Confirm your password'
        : candidate.confirm === candidate.password
          ? undefined
          : 'Passwords do not match';
    return { ...base, confirm };
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setTouched({ name: true, email: true, password: true, confirm: true });
    setErrors(found);

    const firstInvalid = FIELDS.find((key) => found[key] !== undefined);
    if (firstInvalid !== undefined) {
      document.getElementById(`register-${firstInvalid}`)?.focus();
      return;
    }

    setFormError(null);
    setSubmitting(true);
    signUp({ name: values.name, email: values.email, password: values.password }).then(
      () => {
        setSubmitting(false);
        toast({
          variant: 'success',
          message: `Welcome, ${values.name.trim()}! Your account is ready.`,
        });
        router.push('/account');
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

  // Already signed in — signing up again makes no sense.
  if (hydrated && user !== null) {
    return (
      <AuthShell
        title="You are signed in"
        subtitle={`You are already signed in as ${user.email}.`}
        footer={
          <>
            Want to switch accounts?{' '}
            <LinkButton href="/login" variant="ghost" size="sm">
              Sign in
            </LinkButton>
          </>
        }
      >
        <LinkButton href="/account" size="lg" className="w-full">
          Go to your account
        </LinkButton>
      </AuthShell>
    );
  }

  const errorFor = (key: FieldKey): string | undefined =>
    touched[key] === true ? errors[key] : undefined;
  const nameError = errorFor('name');
  const emailError = errorFor('email');
  const passwordError = errorFor('password');
  const confirmError = errorFor('confirm');

  const blur = (key: FieldKey) => () => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    setErrors(validate(values));
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Save your bookings and manage tickets in one place."
      footer={
        <>
          Already have an account?{' '}
          <LinkButton href="/login" variant="ghost" size="sm">
            Sign in
          </LinkButton>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError !== null && (
          <Alert tone="danger" title="Registration failed" role="alert">
            {formError}
          </Alert>
        )}

        <TextField
          id="register-name"
          label="Full name"
          required
          autoComplete="name"
          value={values.name}
          onChange={(event) => {
            const value = event.target.value;
            setValues((prev) => ({ ...prev, name: value }));
            if (touched.name === true) setErrors(validate({ ...values, name: value }));
          }}
          onBlur={blur('name')}
          {...(nameError !== undefined ? { error: nameError } : {})}
        />

        <TextField
          id="register-email"
          label="Email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={(event) => {
            const value = event.target.value;
            setValues((prev) => ({ ...prev, email: value }));
            if (touched.email === true) setErrors(validate({ ...values, email: value }));
          }}
          onBlur={blur('email')}
          {...(emailError !== undefined ? { error: emailError } : {})}
        />

        <TextField
          id="register-password"
          label="Password"
          type={visible ? 'text' : 'password'}
          required
          autoComplete="new-password"
          hint="At least 8 characters."
          value={values.password}
          onChange={(event) => {
            const value = event.target.value;
            setValues((prev) => ({ ...prev, password: value }));
            if (touched.password === true || touched.confirm === true) {
              setErrors(validate({ ...values, password: value }));
            }
          }}
          onBlur={blur('password')}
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

        <TextField
          id="register-confirm"
          label="Confirm password"
          type={visible ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={values.confirm}
          onChange={(event) => {
            const value = event.target.value;
            setValues((prev) => ({ ...prev, confirm: value }));
            if (touched.confirm === true) setErrors(validate({ ...values, confirm: value }));
          }}
          onBlur={blur('confirm')}
          {...(confirmError !== undefined ? { error: confirmError } : {})}
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
