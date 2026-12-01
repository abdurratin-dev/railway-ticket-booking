import type { UserPublic } from '@railway/contracts';
import { ERROR_CODES } from '@railway/contracts';
import { DEMO_ACCOUNTS } from './data';
import { ApiError, delay } from './api';

/**
 * Mock authentication — session state lives in the browser only (mock data,
 * no backend). Demo accounts are listed on the login page. Real endpoints
 * (API-2) arrive with the backend phase; ⏳ Q-03/D4 remain open.
 */

interface RuntimeUser {
  user: UserPublic;
  password: string;
}

/** Users registered during this browser session. */
const runtimeUsers: RuntimeUser[] = [];

/** Test hook. */
export function resetRuntimeUsers(): void {
  runtimeUsers.length = 0;
}

export async function mockLogin(email: string, password: string): Promise<UserPublic> {
  await delay();
  const normalized = email.trim().toLowerCase();

  const demo = DEMO_ACCOUNTS.find((account) => account.email === normalized);
  if (demo) {
    if (demo.password === password) return demo.user;
    throw new ApiError(ERROR_CODES.INVALID_CREDENTIALS, 'Email or password is incorrect.', 401);
  }

  const registered = runtimeUsers.find((entry) => entry.user.email === normalized);
  if (registered) {
    if (registered.password === password) return registered.user;
    throw new ApiError(ERROR_CODES.INVALID_CREDENTIALS, 'Email or password is incorrect.', 401);
  }

  // Uniform message — never reveal whether the account exists (API-2).
  throw new ApiError(ERROR_CODES.INVALID_CREDENTIALS, 'Email or password is incorrect.', 401);
}

export async function mockRegister(input: {
  name: string;
  email: string;
  password: string;
}): Promise<UserPublic> {
  await delay();
  const normalized = input.email.trim().toLowerCase();

  const exists =
    DEMO_ACCOUNTS.some((account) => account.email === normalized) ||
    runtimeUsers.some((entry) => entry.user.email === normalized);
  if (exists) {
    throw new ApiError(
      ERROR_CODES.DUPLICATE_EMAIL,
      'An account with this email already exists.',
      409,
    );
  }

  const user: UserPublic = {
    id: `usr_${Date.now().toString(36)}`,
    name: input.name.trim(),
    email: normalized,
    role: 'customer',
    createdAt: new Date().toISOString(),
  };
  runtimeUsers.push({ user, password: input.password });
  return user;
}
