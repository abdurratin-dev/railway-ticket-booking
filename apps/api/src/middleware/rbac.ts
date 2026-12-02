import type { RequestHandler } from 'express';
import type { UserRole } from '@railway/contracts';
import { ForbiddenError, UnauthenticatedError } from '../lib/errors';
import { ERROR_CODES } from '@railway/contracts';

/**
 * Authorization gate ② (ARC-3 §3.3): role check after `authenticate`.
 * Role hierarchy details remain ⏳ Q-02 — single role per user is assumed
 * (ARC-3 §3.1). Ownership/scoping (gate ③) lives inside services.
 */
export function requireRole(...allowed: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    const user = req.user;
    if (user === undefined) {
      // Defensive: route mounted without authenticate.
      next(new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Sign in required.'));
      return;
    }
    if (!allowed.includes(user.role)) {
      next(new ForbiddenError('Your account does not have access to this area.'));
      return;
    }
    next();
  };
}
