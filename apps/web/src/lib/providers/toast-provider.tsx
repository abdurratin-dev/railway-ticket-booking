'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/**
 * Toasts (UX-2): success/info auto-dismiss after 4s, errors persist until
 * dismissed. Live regions: polite for success/info, assertive for errors
 * (UX-8 A-21).
 */

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  href: string;
}

export interface ToastInput {
  variant: ToastVariant;
  message: string;
  action?: ToastAction;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id = nextId.current++;
    setItems((prev) => [...prev, { ...input, id }]);
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ toast, dismiss }), [toast, dismiss]);

  const errors = items.filter((item) => item.variant === 'error');
  const notices = items.filter((item) => item.variant !== 'error');

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Visual containers only: each toast carries its own role="status"/"alert"
          live region, and generic divs may not be named (axe aria-prohibited-attr). */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 sm:left-auto sm:right-4 sm:items-end sm:px-0">
        {notices.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 sm:left-auto sm:right-4 sm:items-end sm:px-0">
        {errors.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const VARIANT_STYLES: Record<ToastVariant, string> = {
  success: 'border-success-600/30',
  error: 'border-danger-600/30',
  info: 'border-primary-600/30',
};

const VARIANT_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
} as const;

const VARIANT_ICON_COLOR: Record<ToastVariant, string> = {
  success: 'text-success-600',
  error: 'text-danger-600',
  info: 'text-primary-600',
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    if (item.variant === 'error') return;
    const timer = setTimeout(() => onDismiss(item.id), 4000);
    return () => clearTimeout(timer);
  }, [item.id, item.variant, onDismiss]);

  const Icon = VARIANT_ICONS[item.variant];

  return (
    <div
      role={item.variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border bg-white p-4 shadow-3',
        VARIANT_STYLES[item.variant],
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn('mt-0.5 size-5 shrink-0', VARIANT_ICON_COLOR[item.variant])}
      />
      <div className="flex-1 text-sm text-neutral-800">
        {item.message}
        {item.action !== undefined && (
          <Link
            href={item.action.href}
            className="mt-1 block font-semibold text-primary-600 underline hover:text-primary-700"
          >
            {item.action.label}
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="rounded-sm p-1 text-neutral-600 hover:text-neutral-900"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (context === null) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
