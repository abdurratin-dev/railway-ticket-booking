import { createHash, randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import {
  RefreshTokenModel,
  type RefreshTokenRecord,
} from '../../db/models/refresh-token.model';

/**
 * Refresh-token storage (ARC-3 §3.5): opaque random tokens, stored only as
 * SHA-256 hashes, grouped into rotation families for reuse detection.
 */

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Issue and persist a new refresh token. An omitted `familyId` starts a new
 * family (login); passing one continues a rotation chain (refresh).
 * Returns the raw token — shown to the client once, never stored.
 */
export async function issueRefreshToken(
  userId: string,
  ttlDays: number,
  familyId?: Types.ObjectId,
): Promise<string> {
  const token = randomBytes(48).toString('base64url');
  await RefreshTokenModel.create({
    tokenHash: hashToken(token),
    userId: new Types.ObjectId(userId),
    familyId: familyId ?? new Types.ObjectId(),
    expiresAt: new Date(Date.now() + ttlDays * 86_400_000),
    revokedAt: null,
  });
  return token;
}

/** Look up a refresh token by its raw value (hash compare). */
export async function findRefreshToken(token: string): Promise<RefreshTokenRecord | null> {
  return RefreshTokenModel.findOne({ tokenHash: hashToken(token) }).lean();
}

/** Mark one token revoked (rotation/logout). Idempotent. */
export async function revokeRefreshToken(id: Types.ObjectId): Promise<void> {
  await RefreshTokenModel.updateOne(
    { _id: id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

/** Revoke every active token in a rotation family (reuse → theft response). */
export async function revokeTokenFamily(familyId: Types.ObjectId): Promise<void> {
  await RefreshTokenModel.updateMany(
    { familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

/** Revoke every active token of a user (logout — all sessions). */
export async function revokeAllForUser(userId: string): Promise<void> {
  await RefreshTokenModel.updateMany(
    { userId: new Types.ObjectId(userId), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}
