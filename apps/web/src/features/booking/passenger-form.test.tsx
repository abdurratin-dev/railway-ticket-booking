import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SearchResult } from '@railway/contracts';

const navigation = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push, back: navigation.back, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { PassengerForm } from './passenger-form';
import { ToastProvider } from '@/lib/providers/toast-provider';
import { resetFlow, setSeats, startFlow } from '@/lib/booking-flow';

const TRIP: SearchResult = {
  scheduleId: 'sch_1',
  trainId: 'trn_1210',
  trainNumber: '1210',
  trainName: 'Subarna Express',
  departureTime: '07:00',
  arrivalTime: '11:40',
  dayOffset: 0,
  durationMinutes: 280,
  stopsTouched: 4,
  seatsAvailable: 69,
  classes: [{ class: 'AC', seatsAvailable: 20 }],
};

function renderForm() {
  return render(
    <ToastProvider>
      <PassengerForm />
    </ToastProvider>,
  );
}

/**
 * Passenger step (AC-011): one field per seat, inline validation on submit,
 * focus jumps to the first invalid field, and the empty-flow guard.
 */
describe('PassengerForm', () => {
  beforeEach(() => {
    resetFlow();
    navigation.push.mockClear();
  });

  it('shows the empty-flow state when no seats were selected', () => {
    startFlow({ trip: TRIP, origin: 'DHA', destination: 'CTG', date: '2026-12-15' });
    renderForm();

    expect(screen.getByRole('heading', { name: 'No seats selected' })).toBeInTheDocument();
  });

  it('requires a name for every seat and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    startFlow({ trip: TRIP, origin: 'DHA', destination: 'CTG', date: '2026-12-15' });
    setSeats([
      { coachCode: 'A', seat: '1' },
      { coachCode: 'A', seat: '2' },
    ]);
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));

    const invalid = screen.getAllByRole('textbox');
    expect(invalid).toHaveLength(2);
    for (const input of invalid) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
    expect(document.activeElement).toBe(invalid[0]);
    expect(navigation.push).not.toHaveBeenCalled();
    expect(
      screen.getAllByText('Enter the name as shown on the ticket (2–100 characters)'),
    ).toHaveLength(2);
  });

  it('clears the error once a valid name is typed', async () => {
    const user = userEvent.setup();
    startFlow({ trip: TRIP, origin: 'DHA', destination: 'CTG', date: '2026-12-15' });
    setSeats([{ coachCode: 'A', seat: '1' }]);
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');

    await user.type(screen.getByRole('textbox'), 'Md Rahman');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid', 'true');
  });
});
