import type { RequestHandler } from 'express';
import { ERROR_CODES } from '@railway/contracts';
import { UnauthenticatedError } from '../lib/errors';
import { verifyAccessToken } from '../lib/token';
import { findActiveUserById } from '../modules/users/users.repository';

/**
 * Authentication gate ① (ARC-3 §3.3): verifies the bearer JWT, then re-reads
 * the user so the attached role/status are authoritative — token claims are
 * never trusted for authorization (FR-038, "never trust client-supplied
 * roles"). Disabled or deleted users fail here immediately.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.headers.authorization;
    if (header === undefined || !header.startsWith('Bearer ')) {
      throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Sign in required.');
    }

    const claims = await verifyAccessToken(header.slice('Bearer '.length));
    const user = await findActiveUserById(claims.sub);
    if (user === null) {
      throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Sign in required.');
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
    next();
  } catch (error) {
    next(error);
  }
};
