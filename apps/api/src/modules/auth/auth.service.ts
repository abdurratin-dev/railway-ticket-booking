import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import {
  ERROR_CODES,
  type LoginInput,
  type RefreshResponse,
  type RegisterInput,
  type TokenResponse,
  type UserPublic,
} from '@railway/contracts';
import { env } from '../../config/env';
import { ConflictError, UnauthenticatedError } from '../../lib/errors';
import { isDuplicateKeyError } from '../../lib/mongo';
import { ACCESS_TOKEN_TTL_SECONDS, signAccessToken, verifyAccessToken } from '../../lib/token';
import { UserModel } from '../../db/models/user.model';
import { findActiveUserById, findUserByEmail } from '../users/users.repository';
import { toUserPublic } from '../users/users.mapper';
import * as refreshTokens from './refresh-token.repository';

/** bcrypt cost (AGENTS.md §5) — 10 is the demo-appropriate default. */
const BCRYPT_ROUNDS = 10;

/**
 * Pre-hashed stand-in so "unknown email" and "wrong password" take the same
 * time — no user-enumeration timing oracle (API-2 uniform 401).
 */
let dummyHashPromise: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= bcrypt.hash(randomBytes(16).toString('hex'), BCRYPT_ROUNDS);
  return dummyHashPromise;
}

/** POST /auth/register — always creates a `customer` account (never client roles). */
export async function register(input: RegisterInput): Promise<UserPublic> {
  const existing = await UserModel.findOne({ email: input.email }).lean();
  if (existing !== null) {
    throw new ConflictError(ERROR_CODES.DUPLICATE_EMAIL, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  try {
    // role/status come from schema defaults — the strict input schema carries
    // no role field, so a client can never supply one (FR-038, AGENTS.md §5).
    const created = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
    return toUserPublic(created);
  } catch (error) {
    // Unique-email race: two registers at once → second gets E11000.
    if (isDuplicateKeyError(error)) {
      throw new ConflictError(ERROR_CODES.DUPLICATE_EMAIL, 'An account with this email already exists.');
    }
    throw error;
  }
}

/** POST /auth/login — uniform 401 for unknown email/bad password/disabled. */
export async function login(input: LoginInput): Promise<TokenResponse> {
  const user = await findUserByEmail(input.email);
  const storedHash = user === null ? await getDummyHash() : user.passwordHash;
  const passwordOk = await bcrypt.compare(input.password, storedHash);

  if (user === null || !passwordOk || user.status !== 'active') {
    throw new UnauthenticatedError(ERROR_CODES.INVALID_CREDENTIALS, 'Email or password is incorrect.');
  }

  const userId = user._id.toString();
  const accessToken = await signAccessToken({ sub: userId, role: user.role });
  const refreshToken = await refreshTokens.issueRefreshToken(userId, env.REFRESH_TOKEN_TTL_DAYS);

  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    refreshToken,
    user: toUserPublic(user),
  };
}

/**
 * POST /auth/refresh — rotation (ARC-3 §3.5): the presented token is revoked
 * and a new one issued in the same family. Presenting an already-rotated
 * token means theft → the whole family is revoked (TOKEN_REUSED).
 */
export async function refresh(rawToken: string): Promise<RefreshResponse> {
  const stored = await refreshTokens.findRefreshToken(rawToken);
  if (stored === null) {
    throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Refresh token is invalid.');
  }
  if (stored.revokedAt !== null) {
    await refreshTokens.revokeTokenFamily(stored.familyId);
    throw new UnauthenticatedError(
      ERROR_CODES.TOKEN_REUSED,
      'This session was revoked. Sign in again.',
    );
  }
  if (stored.expiresAt.getTime() <= Date.now()) {
    throw new UnauthenticatedError(ERROR_CODES.TOKEN_EXPIRED, 'Your session expired. Sign in again.');
  }

  const user = await findActiveUserById(stored.userId.toString());
  if (user === null) {
    throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Refresh token is invalid.');
  }

  await refreshTokens.revokeRefreshToken(stored._id);
  const nextRefresh = await refreshTokens.issueRefreshToken(
    user._id.toString(),
    env.REFRESH_TOKEN_TTL_DAYS,
    stored.familyId,
  );
  const accessToken = await signAccessToken({ sub: user._id.toString(), role: user.role });

  return { accessToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS, refreshToken: nextRefresh };
}

/**
 * POST /auth/logout — idempotent 204 (API-2): revokes the caller's refresh
 * tokens when a valid access token is present, and succeeds anyway for
 * stale/missing tokens. The openapi contract has no logout body, so
 * revocation is user-scoped (all sessions of that user).
 */
export async function logout(authorization: string | undefined): Promise<void> {
  if (authorization === undefined || !authorization.startsWith('Bearer ')) return;
  try {
    const claims = await verifyAccessToken(authorization.slice('Bearer '.length));
    await refreshTokens.revokeAllForUser(claims.sub);
  } catch {
    // Stale/invalid access token — logout stays204 (idempotent by design).
  }
}

/** GET /auth/me — fresh read of the authenticated user (authoritative role). */
export async function me(userId: string): Promise<UserPublic> {
  const user = await findActiveUserById(userId);
  if (user === null) {
    throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Sign in required.');
  }
  return toUserPublic(user);
}
