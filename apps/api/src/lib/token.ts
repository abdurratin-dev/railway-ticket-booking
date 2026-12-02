import { SignJWT, jwtVerify } from 'jose';
import { JWTExpired } from 'jose/errors';
import { ERROR_CODES, type UserRole } from '@railway/contracts';
import { env } from '../config/env';
import { UnauthenticatedError } from './errors';

/**
 * Access-token issuance/verification (ARC-3 §3.5: stateless JWT, short TTL).
 *
 * The `role` claim is informational only — every request re-reads the
 * authoritative role from the database in the authenticate middleware, so a
 * stale or tampered role claim can never grant access (FR-038, "never trust
 * client-supplied roles").
 */
const secret = new TextEncoder().encode(env.JWT_SECRET);

export interface AccessClaims {
  sub: string;
  role: UserRole;
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${env.ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret);
}

/** Verifies signature + expiry; throws 401 TOKEN_EXPIRED / TOKEN_INVALID. */
export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });

    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Invalid access token.');
    }

    const role = payload.role;
    const isRole = role === 'customer' || role === 'staff' || role === 'admin';
    return { sub: payload.sub, role: isRole ? role : 'customer' };
  } catch (error) {
    if (error instanceof UnauthenticatedError) throw error;
    if (error instanceof JWTExpired) {
      throw new UnauthenticatedError(ERROR_CODES.TOKEN_EXPIRED, 'Your session expired. Sign in again.');
    }
    throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Invalid or missing access token.');
  }
}

/** Returns seconds until the access token expires (login/refresh response). */
export const ACCESS_TOKEN_TTL_SECONDS = env.ACCESS_TOKEN_TTL_SECONDS;
