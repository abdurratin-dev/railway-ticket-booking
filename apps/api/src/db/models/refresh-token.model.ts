import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Stored refresh token (ARC-3 §3.5: opaque random token, rotation + reuse
 * detection). Only the SHA-256 hash is stored — a database leak never exposes
 * usable tokens.
 */
export interface RefreshTokenRecord {
  _id: Types.ObjectId;
  tokenHash: string;
  userId: Types.ObjectId;
  /** Groups a rotation chain so reuse of any member revokes the family. */
  familyId: Types.ObjectId;
  expiresAt: Date;
  /** null = still active; set on rotation, logout, or reuse revocation. */
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<RefreshTokenRecord>(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    familyId: { type: Schema.Types.ObjectId, required: true, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Background cleanup of long-expired rows (explicit checks still gate logic).
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RefreshTokenDocument = HydratedDocument<RefreshTokenRecord>;

export const RefreshTokenModel = model<RefreshTokenRecord>('RefreshToken', refreshTokenSchema);
