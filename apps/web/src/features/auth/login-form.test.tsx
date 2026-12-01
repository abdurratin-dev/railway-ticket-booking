import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push, back: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { LoginForm } from './login-form';
import { resetSession } from '@/lib/session';

/**
 * Sign-in form (FR-037/038): required fields, uniform invalid-credential
 * copy (no account enumeration), and the demo-account convenience fill.
 */
describe('LoginForm', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetSession();
    navigation.push.mockClear();
  });

  it('flags an empty submit', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it('shows a uniform message for wrong credentials', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/^email/iu), 'customer@demo.railway');
    await user.type(screen.getByLabelText(/^password/iu), 'not-the-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Email or password is incorrect.');
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it('fills the form from a demo account shortcut', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole('button', { name: /staff@demo\.railway/u }));

    expect(screen.getByLabelText(/^email/iu)).toHaveValue('staff@demo.railway');
    expect(screen.getByLabelText(/^password/iu)).toHaveValue('demo1234');
  });

  it('toggles the password visibility', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const password = screen.getByLabelText(/^password/iu);
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });
});
