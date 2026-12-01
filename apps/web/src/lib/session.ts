import { useMemo } from 'react';
import type { UserPublic, UserRole } from '@railway/contracts';
import { createStore, useStore } from '@/lib/client-store';
import { mockLogin, mockRegister } from '@/lib/mock/api-auth';

/**
 * Mock session — browser-local sign-in against demo accounts (mock data only;
 * the real auth endpoints arrive with the backend phase, API-2).
 * UI role gating is cosmetic; the server always enforces (FR-038).
 */

const STORAGE_KEY = 'railway.session.v1';
const ROLES: UserRole[] = ['customer', 'staff', 'admin'];

/** Never trust stored JSON — validate shape before use (AGENTS.md §5). */
function parseStoredUser(raw: string | null): UserPublic | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as Partial<UserPublic>;
    if (
      typeof candidate.id === 'string' &&
      typeof candidate.name === 'string' &&
      typeof candidate.email === 'string' &&
      typeof candidate.role === 'string' &&
      ROLES.includes(candidate.role as UserRole) &&
      typeof candidate.createdAt === 'string'
    ) {
      return candidate as UserPublic;
    }
    return null;
  } catch {
    return null;
  }
}

const sessionStore = createStore<UserPublic | null>({
  server: null,
  load: () => {
    try {
      return parseStoredUser(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  },
  save: (user) => {
    if (user === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  },
});

export type SessionStatus = 'authenticated' | 'unauthenticated';

async function signIn(email: string, password: string): Promise<void> {
  const user = await mockLogin(email, password);
  sessionStore.set(user);
}

async function signUp(input: { name: string; email: string; password: string }): Promise<void> {
  const user = await mockRegister(input);
  sessionStore.set(user);
}

function signOut(): void {
  sessionStore.set(null);
}

/** Test hook — clears the in-memory session between test cases. */
export function resetSession(): void {
  sessionStore.set(null);
}

interface SessionValue {
  user: UserPublic | null;
  status: SessionStatus;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => void;
}

export function useSession(): SessionValue {
  const user = useStore(sessionStore);
  return useMemo<SessionValue>(
    () => ({
      user,
      status: user === null ? 'unauthenticated' : 'authenticated',
      signIn,
      signUp,
      signOut,
    }),
    [user],
  );
}
