import type { Types } from 'mongoose';

export const USER_ROLES = ['CUSTOMER', 'OPERATOR', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'SUSPENDED', 'INACTIVE'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/**
 * Domain identity — the same documents Better Auth reads/writes through its
 * `users` collection mapping (config/auth.ts). Credentials (password hash,
 * OAuth tokens) live in Better Auth's `accounts`, never here.
 */
export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  /** Better Auth field — true once the confirmation link is used. */
  emailVerified: boolean;
  /** Better Auth's profile picture field (docs called it profilePicture). */
  image: string | null;
  /** Sparse-unique: null for Google sign-ups until profile completion. */
  phone: string | null;
  role: UserRole;
  /** Staff identifier — null for customers. */
  employeeId: string | null;
  /** Required exactly when role = OPERATOR (schema-enforced). */
  branchId: Types.ObjectId | null;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}
