import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AvailabilityCoach, SeatRef } from '@railway/contracts';
import { SeatMap } from './seat-map';

/**
 * Seat map accessibility + interaction (AC-006/007): full aria-labels,
 * pressed state, non-selectable seats ignored, legend + counter present.
 */

const COACHES: AvailabilityCoach[] = [
  {
    coachCode: 'A',
    seats: [
      { seat: '1', status: 'available' },
      { seat: '2', status: 'booked' },
      { seat: '3', status: 'held' },
      { seat: '4', status: 'out_of_service' },
    ],
  },
  { coachCode: 'B', seats: [{ seat: '7', status: 'available' }] },
];

function setup(selected: SeatRef[] = []) {
  const onToggle = vi.fn();
  render(
    <SeatMap
      coaches={COACHES}
      selected={selected}
      maxSeats={4}
      onToggle={onToggle}
      coachClassLabel={() => 'Sleeper'}
    />,
  );
  return { onToggle };
}

describe('SeatMap', () => {
  it('labels every seat with its number, coach, and state', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Seat 1, coach A, available' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat 2, coach A, booked' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat 3, coach A, held' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Seat 4, coach A, out of service' }),
    ).toBeInTheDocument();
  });

  it('marks selection with aria-pressed and a "selected" label', () => {
    setup([{ coachCode: 'A', seat: '1' }]);

    const seat = screen.getByRole('button', { name: 'Seat 1, coach A, selected' });
    expect(seat).toHaveAttribute('aria-pressed', 'true');
  });

  it('ignores clicks on seats that cannot be selected', async () => {
    const user = userEvent.setup();
    const { onToggle } = setup();

    await user.click(screen.getByRole('button', { name: /seat 2, coach a, booked/iu }));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('reports a clicked available seat to the parent', async () => {
    const user = userEvent.setup();
    const { onToggle } = setup();

    await user.click(screen.getByRole('button', { name: /seat 1, coach a, available/iu }));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith({ coachCode: 'A', seat: '1' });
  });

  it('keeps a raced seat (selected but no longer available) deselectable', async () => {
    const user = userEvent.setup();
    const { onToggle } = setup([{ coachCode: 'A', seat: '2' }]);

    const seat = screen.getByRole('button', {
      name: 'Seat 2, coach A, selected — no longer available, deselect it',
    });
    expect(seat).not.toHaveAttribute('aria-disabled', 'true');

    await user.click(seat);
    expect(onToggle).toHaveBeenCalledWith({ coachCode: 'A', seat: '2' });
  });

  it('shows the selection counter and a text legend (never colour alone)', () => {
    setup([{ coachCode: 'A', seat: '1' }]);

    expect(screen.getByText('1 of 4 seats selected')).toBeInTheDocument();
    for (const label of ['Free', 'Selected', 'Held', 'Booked', 'Unavailable']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});
