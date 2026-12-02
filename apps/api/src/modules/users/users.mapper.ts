import type { AdminUser, UserPublic } from '@railway/contracts';
import type { UserRecord } from '../../db/models/user.model';

/** Wire projection of a user — never exposes password hash or tokens (API-2). */
export function toUserPublic(record: UserRecord): UserPublic {
  return {
    id: record._id.toString(),
    name: record.name,
    email: record.email,
    role: record.role,
    createdAt: record.createdAt.toISOString(),
  };
}

/** Admin user row (API-7 §7.3): UserPublic + account status. */
export function toAdminUser(record: UserRecord): AdminUser {
  return { ...toUserPublic(record), status: record.status };
}
