import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import mongoose from 'mongoose';
import { env } from './env.js';

type Auth = ReturnType<typeof betterAuth>;

let auth: Auth | null = null;

/**
 * Better Auth instance, created lazily on first use.
 *
 * Why lazy: the MongoDB adapter needs mongoose's live `Db`, which only exists
 * after `connectDB()` (server.ts boots in that order), so the instance cannot
 * be built at import time.
 *
 * Collection mapping (docs/database-schema.md §4.1, authentication.md §1):
 * - `user.modelName: 'users'` points Better Auth's user model at OUR `users`
 *   collection → exactly one identity store, no duplicate accounts. Mongoose
 *   and Better Auth write the same documents (Better Auth via the native
 *   driver, which bypasses Mongoose validation — services re-validate).
 * - `session` / `account` / `verification` stay Better Auth's own collections,
 *   never hand-modeled by us (their credentials, OAuth tokens and reset
 *   tokens live there only).
 * - `transaction: false`: Better Auth defaults to multi-document transactions
 *   when given a client, but a standalone MongoDB (dev) has no replica set.
 *   `false` runs the writes sequentially and works on any topology.
 */
export function getAuth(): Auth {
  if (auth === null) {
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('getAuth() called before the MongoDB connection is open');
    }

    const options: BetterAuthOptions = {
      secret: env.authSecret,
      baseURL: env.authBaseUrl,
      database: mongodbAdapter(db, { transaction: false }),
      // Email+password is the primary credential provider (authentication.md);
      // disabled by default in Better Auth.
      emailAndPassword: { enabled: true },
      user: {
        modelName: 'users',
        additionalFields: {
          // Domain fields our services own: never accepted as sign-up/update
          // input (input: false) — no privilege escalation via auth endpoints.
          role: { type: 'string', required: false, defaultValue: 'CUSTOMER', input: false },
          status: { type: 'string', required: false, defaultValue: 'ACTIVE', input: false },
          branchId: { type: 'string', required: false, input: false },
          employeeId: { type: 'string', required: false, input: false },
          // Customers may provide/update their phone (Google sign-up has none —
          // stored as null; the Mongoose partial unique index only enforces
          // uniqueness over actual strings).
          phone: { type: 'string', required: false },
        },
      },
    };
    auth = betterAuth(options);
  }
  return auth;
}
