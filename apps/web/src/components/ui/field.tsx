import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/cn';

/**
 * Form field primitives (UX-6 §6.3): label always visible, error text linked
 * via aria-describedby + aria-invalid (UX-8 A-15/A-16), 44px touch target.
 */

const FIELD_BASE =
  'w-full rounded-md border bg-white px-3 text-sm text-neutral-800 placeholder:text-neutral-500 transition-colors duration-150 ease-rail focus:border-primary-600 disabled:bg-neutral-100 disabled:text-neutral-400';

const FIELD_STATE = {
  idle: 'border-neutral-200',
  error: 'border-danger-500',
} as const;

interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  hideLabel?: boolean;
  children: (describedBy: string | undefined) => ReactNode;
}

/** Shared label/error/description wiring for all field types. */
export function FieldShell({
  id,
  label,
  error,
  hint,
  required,
  hideLabel,
  children,
}: FieldShellProps) {
  const hintId = hint !== undefined ? `${id}-hint` : undefined;
  const errorId = error !== undefined ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label
        htmlFor={id}
        className={cn(
          'mb-1.5 block text-sm font-semibold text-neutral-800',
          hideLabel === true && 'sr-only',
        )}
      >
        {label}
        {required === true && (
          <span aria-hidden="true" className="ml-0.5 text-danger-600">
            *
          </span>
        )}
      </label>
      {children(describedBy)}
      {hint !== undefined && (
        <p id={hintId} className="mt-1.5 text-xs text-neutral-600">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Label hidden visually but kept for screen readers. */
  hideLabel?: boolean;
  /**
   * Interactive control overlaid inside the field's right edge (e.g. the
   * password show/hide button). The input reserves room for it automatically.
   */
  trailing?: ReactNode;
};

export function TextField({
  label,
  error,
  hint,
  hideLabel = false,
  required,
  className,
  trailing,
  ...input
}: TextFieldProps) {
  const { id } = input;
  return (
    <FieldShell
      id={id}
      label={label}
      {...(error !== undefined ? { error } : {})}
      {...(hint !== undefined ? { hint } : {})}
      {...(required === true ? { required: true } : {})}
      {...(hideLabel ? { hideLabel: true } : {})}
    >
      {(describedBy) => (
        <div className="relative">
          <input
            {...input}
            required={required}
            aria-invalid={error !== undefined || undefined}
            aria-describedby={describedBy}
            className={cn(
              FIELD_BASE,
              'min-h-11',
              error !== undefined ? FIELD_STATE.error : FIELD_STATE.idle,
              trailing !== undefined && 'pr-11',
              className,
            )}
          />
          {trailing}
        </div>
      )}
    </FieldShell>
  );
}

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
};

export function SelectField({
  label,
  error,
  hint,
  required,
  className,
  children,
  ...select
}: SelectFieldProps) {
  const { id } = select;
  return (
    <FieldShell
      id={id}
      label={label}
      {...(error !== undefined ? { error } : {})}
      {...(hint !== undefined ? { hint } : {})}
      {...(required === true ? { required: true } : {})}
    >
      {(describedBy) => (
        <select
          {...select}
          required={required}
          aria-invalid={error !== undefined || undefined}
          aria-describedby={describedBy}
          className={cn(
            FIELD_BASE,
            'min-h-11',
            error !== undefined ? FIELD_STATE.error : FIELD_STATE.idle,
            className,
          )}
        >
          {children}
        </select>
      )}
    </FieldShell>
  );
}

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function TextAreaField({
  label,
  error,
  hint,
  required,
  className,
  ...textarea
}: TextAreaFieldProps) {
  const { id } = textarea;
  return (
    <FieldShell
      id={id}
      label={label}
      {...(error !== undefined ? { error } : {})}
      {...(hint !== undefined ? { hint } : {})}
      {...(required === true ? { required: true } : {})}
    >
      {(describedBy) => (
        <textarea
          {...textarea}
          required={required}
          aria-invalid={error !== undefined || undefined}
          aria-describedby={describedBy}
          className={cn(
            FIELD_BASE,
            'min-h-24 py-2',
            error !== undefined ? FIELD_STATE.error : FIELD_STATE.idle,
            className,
          )}
        />
      )}
    </FieldShell>
  );
}
