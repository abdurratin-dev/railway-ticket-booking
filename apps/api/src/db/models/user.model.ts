import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { USER_ROLES, USER_STATUSES, type UserRole, type UserStatus } from '@railway/contracts';

/** User record — credentials + role (ARC-6 §6.1 users/auth own this data). */
export interface UserRecord {
  _id: Types.ObjectId;
  name: string;
  email: string;
  /**
   * bcrypt hash. `select: false` keeps it out of every query unless
   * explicitly requested — never returned, never logged (AGENTS.md §5).
   */
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserRecord>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true, // email uniqueness (API-2 DUPLICATE_EMAIL)
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: [...USER_ROLES], required: true, default: 'customer' },
    status: { type: String, enum: [...USER_STATUSES], required: true, default: 'active' },
  },
  { timestamps: true },
);

export type UserDocument = HydratedDocument<UserRecord>;

export const UserModel = model<UserRecord>('User', userSchema);
