import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { VerificationResult, VerificationVerdict } from '@railway/contracts';
import { VerdictCard } from './verdict-card';

/**
 * Verdict matrix (UX-5 §5.3, AC-031–033): each verdict announces word +
 * message assertively, with icon + word + colour — never colour alone.
 */

function resultFor(verdict: VerificationVerdict, message: string): VerificationResult {
  return {
    verdict,
    pnr: 'XR7K2M9Q',
    checkedAt: '2026-12-16T14:02:00.000Z',
    trip: { trainNumber: '1230', date: '2026-12-16', origin: 'DHA', destination: 'CTG' },
    passengers: [{ name: 'Md Rahman', coachCode: 'A', seat: '12' }],
    message,
  };
}

const MATRIX: ReadonlyArray<{ verdict: VerificationVerdict; word: string; message: string }> = [
  { verdict: 'VALID', word: 'VALID', message: 'Ticket confirmed for this trip.' },
  {
    verdict: 'CANCELLED',
    word: 'CANCELLED',
    message: 'This booking was cancelled. Do not accept.',
  },
  { verdict: 'NOT_CONFIRMED', word: 'NOT CONFIRMED', message: 'Payment not completed (pending).' },
  {
    verdict: 'TRIP_MISMATCH',
    word: 'DIFFERENT TRIP',
    message: 'Valid ticket, but for another trip.',
  },
  { verdict: 'INVALID', word: 'INVALID', message: 'Ticket not found — check the code.' },
];

describe('VerdictCard', () => {
  for (const entry of MATRIX) {
    it(`announces ${entry.verdict} as "${entry.word}" with its message`, () => {
      const result = resultFor(entry.verdict, entry.message);
      render(<VerdictCard result={result} onScanNext={() => {}} />);

      const region = screen.getByLabelText(`Ticket ${entry.word}. ${entry.message}`);
      expect(region).toHaveAttribute('aria-live', 'assertive');
      expect(region).toHaveTextContent(entry.word);
      expect(region).toHaveTextContent(entry.message);
      expect(region).toHaveTextContent('XR7K2M9Q');
    });
  }

  it('shows the trip and passenger details (no payment data)', () => {
    render(<VerdictCard result={resultFor('VALID', 'ok')} onScanNext={() => {}} />);

    expect(screen.getByText('Train')).toBeInTheDocument();
    expect(screen.getByText('1230')).toBeInTheDocument();
    expect(screen.getByText(/Dhaka \(DHA\) → Chittagong \(CTG\)/u)).toBeInTheDocument();
    expect(screen.getByText('Md Rahman')).toBeInTheDocument();
    expect(screen.getByText('Seat A-12')).toBeInTheDocument();
    expect(screen.queryByText(/৳|payment|card/iu)).not.toBeInTheDocument();
  });

  it('clears the result when the checker moves to the next ticket', async () => {
    const user = userEvent.setup();
    const onScanNext = vi.fn();
    render(<VerdictCard result={resultFor('VALID', 'ok')} onScanNext={onScanNext} />);

    await user.click(screen.getByRole('button', { name: /check next ticket/iu }));
    expect(onScanNext).toHaveBeenCalledTimes(1);
  });
});
