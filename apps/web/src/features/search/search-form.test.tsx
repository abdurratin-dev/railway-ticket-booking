import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push, back: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { SearchForm } from './search-form';

/**
 * Search validation (AC-003/AC-004): required fields, same-origin rejection,
 * past-date rejection, and a valid submit navigating to /search.
 */
describe('SearchForm', () => {
  it('flags missing origin and destination on submit', async () => {
    const user = userEvent.setup();
    render(<SearchForm />);

    await user.click(screen.getByRole('button', { name: /search trains/i }));

    expect(screen.getAllByText('This field is required')).toHaveLength(2);
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it('rejects a search where origin and destination are the same', async () => {
    const user = userEvent.setup();
    render(<SearchForm />);

    await user.selectOptions(screen.getByLabelText(/from/i), 'DHA');
    await user.selectOptions(screen.getByLabelText(/to/i), 'DHA');
    await user.click(screen.getByRole('button', { name: /search trains/i }));

    expect(screen.getByText('Origin and destination must be different')).toBeInTheDocument();
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it('rejects a past travel date', async () => {
    const user = userEvent.setup();
    render(<SearchForm />);

    await user.selectOptions(screen.getByLabelText(/from/i), 'DHA');
    await user.selectOptions(screen.getByLabelText(/to/i), 'CTG');
    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: '2020-01-01' } });
    await user.click(screen.getByRole('button', { name: /search trains/i }));

    expect(screen.getByText('Choose today or a future date.')).toBeInTheDocument();
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it('navigates to the results page for a valid search', async () => {
    const user = userEvent.setup();
    render(<SearchForm initialValues={{ origin: 'DHA', destination: 'CTG' }} />);

    await user.click(screen.getByRole('button', { name: /search trains/i }));

    expect(navigation.push).toHaveBeenCalledWith(
      expect.stringMatching(/^\/search\?origin=DHA&destination=CTG&date=\d{4}-\d{2}-\d{2}$/u),
    );
  });
});
