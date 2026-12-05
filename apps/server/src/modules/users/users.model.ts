import { Schema, model, type Types } from 'mongoose';
import { USER_ROLES, USER_STATUSES, type IUser } from './users.interface.js';

/**
 * users — one identity store shared with Better Auth (config/auth.ts maps
 * Better Auth's user model onto this collection; credentials live in
 * Better Auth's `accounts`). Indexes: email unique (auth), phone partial
 * unique (Google sign-ups have none), role/status for admin filters.
 */
const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    emailVerified: { type: Boolean, required: true, default: false },
    image: { type: String, default: null },
    phone: { type: String, default: null, trim: true },
    role: { type: String, enum: [...USER_ROLES], required: true, default: 'CUSTOMER' },
    employeeId: { type: String, default: null, trim: true },
    branchId: {
      type: Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
      validate: {
        validator: function (this: unknown, value: Types.ObjectId | null): boolean {
          const { role } = this as { role?: string };
          return role !== 'OPERATOR' || value != null;
        },
        message: 'branchId is required for operators',
      },
    },
    status: { type: String, enum: [...USER_STATUSES], required: true, default: 'ACTIVE' },
  },
  {
    collection: 'users',
    timestamps: true,
  },
);

// Phone uniqueness only over actual strings — nulls (Google sign-ups before
// profile completion) must never collide (docs/database-schema.md §4.5).
UserSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } },
);
UserSchema.index({ role: 1 });
UserSchema.index({ status: 1 });

export const User = model<IUser>('User', UserSchema, 'users');
