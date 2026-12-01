import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Button (UX-6 §6.1): primary/secondary/ghost/danger variants, min height
 * 44px (touch target, UX-8 A-09), disabled + loading states.
 */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'lg' | 'sm';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-150 ease-rail disabled:cursor-not-allowed disabled:opacity-50';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-700',
  secondary:
    'border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100 active:bg-neutral-200',
  ghost: 'text-primary-600 hover:bg-primary-50 active:bg-primary-100',
  danger: 'bg-danger-600 text-white hover:bg-danger-500 active:bg-danger-500',
};

const SIZES: Record<Size, string> = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-6 text-base',
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
  className?: string;
}

type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>;

function classes(variant: Variant, size: Size, className: string | undefined): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      className={classes(variant, size, className)}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

interface LinkButtonProps extends CommonProps {
  href: string;
  ariaLabel?: string;
}

/** Anchor styled as a button — for navigation CTAs (real links, not buttons). */
export function LinkButton({
  href,
  variant = 'primary',
  size = 'md',
  className,
  children,
  ariaLabel,
}: LinkButtonProps) {
  return (
    <Link href={href} aria-label={ariaLabel} className={classes(variant, size, className)}>
      {children}
    </Link>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}
