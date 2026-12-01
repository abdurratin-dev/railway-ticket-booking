'use client';

import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ApiError, cancelBooking, estimateCancellation } from '@/lib/mock/api';
import type { CancellationEstimate } from '@railway/contracts';
import { errorCopy } from '@/lib/error-copy';
import { formatCurrency, formatDateTime } from '@/lib/format';

/**
 * Cancel-booking confirm modal (UX-3 §3.9, US-011/012): refund estimate from
 * the estimate endpoint, blocked state keeps the danger button disabled and
 * explains why (AC-023). Mounted only while open, so the estimate refetches
 * every time — no setState synchronously in the effect body.
 */

type EstimateState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; estimate: CancellationEstimate };

export function CancelDialog({
  pnr,
  onClose,
  onCancelled,
}: {
  pnr: string;
  onClose: () => void;
  onCancelled: (input: { refundAmount: number; currency: string }) => void;
}) {
  const [state, setState] = useState<EstimateState>({ phase: 'loading' });
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    estimateCancellation(pnr).then(
      (estimate) => setState({ phase: 'ready', estimate }),
      (error: unknown) =>
        setState({
          phase: 'error',
          message:
            error instanceof ApiError
              ? errorCopy(error.code)
              : 'Something went wrong. Please try again.',
        }),
    );
  }, [pnr]);

  const retry = () => {
    setState({ phase: 'loading' });
    estimateCancellation(pnr).then(
      (estimate) => setState({ phase: 'ready', estimate }),
      () => setState({ phase: 'error', message: 'Could not load the refund estimate. Try again.' }),
    );
  };

  const confirm = () => {
    setCancelError(null);
    setCancelling(true);
    cancelBooking(pnr).then(
      (result) => {
        setCancelling(false);
        onCancelled({
          refundAmount: result.refund.amount,
          currency: result.refund.currency,
        });
      },
      (error: unknown) => {
        setCancelling(false);
        setCancelError(
          error instanceof ApiError
            ? errorCopy(error.code)
            : 'Something went wrong. Please try again.',
        );
      },
    );
  };

  const estimate = state.phase === 'ready' ? state.estimate : null;
  const allowed = estimate?.allowed === true;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Cancel booking ${pnr}?`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={cancelling}>
            Keep booking
          </Button>
          <Button
            variant="danger"
            onClick={confirm}
            loading={cancelling}
            disabled={!allowed || state.phase !== 'ready'}
          >
            {cancelling ? 'Cancelling…' : 'Cancel & refund'}
          </Button>
        </>
      }
    >
      {state.phase === 'loading' && (
        <p aria-busy="true" className="text-sm text-neutral-600">
          Loading refund estimate…
        </p>
      )}

      {state.phase === 'error' && (
        <div>
          <Alert tone="danger" title="Estimate unavailable" role="alert">
            {state.message}
          </Alert>
          <div className="mt-3">
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
          </div>
        </div>
      )}

      {state.phase === 'ready' && (
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            This releases your seats immediately and cannot be undone.
          </p>

          {allowed &&
          estimate !== null &&
          estimate.fee !== null &&
          estimate.refundAmount !== null ? (
            <div className="rounded-md border border-neutral-200 bg-neutral-50 p-4 text-sm">
              <h3 className="font-semibold text-neutral-800">Refund estimate</h3>
              <dl className="mt-2 space-y-1">
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-600">Fare paid</dt>
                  <dd className="tabular-nums text-neutral-800">
                    {formatCurrency(estimate.fee.amount + estimate.refundAmount.amount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-600">Cancellation fee</dt>
                  <dd className="tabular-nums text-neutral-800">
                    − {formatCurrency(estimate.fee.amount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-neutral-200 pt-1 font-semibold">
                  <dt className="text-neutral-800">You will receive</dt>
                  <dd className="tabular-nums text-neutral-900">
                    {formatCurrency(estimate.refundAmount.amount)}
                  </dd>
                </div>
              </dl>
              {estimate.cutoffAt !== null && (
                <p className="mt-2 text-xs text-neutral-600">
                  Cancel before {formatDateTime(estimate.cutoffAt)} (policy pending ⏳ Q-17).
                </p>
              )}
            </div>
          ) : (
            <Alert tone="warning" title="Cancellation not available" role="status">
              {estimate?.reason ?? 'This booking cannot be cancelled.'}
            </Alert>
          )}

          {cancelError !== null && (
            <Alert tone="danger" title="Cancellation failed" role="alert">
              {cancelError}
            </Alert>
          )}
        </div>
      )}
    </Modal>
  );
}
