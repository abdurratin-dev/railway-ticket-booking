import { Types } from 'mongoose';
import { UserModel, type UserRecord } from '../../db/models/user.model';

/**
 * User repository (ARC-2: routes never touch models directly).
 * Reads use `lean()` — services map plain records to DTOs.
 */

/** Active user by id, or null (missing/disabled/invalid id). */
export async function findActiveUserById(id: string): Promise<UserRecord | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  return UserModel.findOne({ _id: id, status: 'active' }).lean();
}

/** User by email including the password hash (login only — AGENTS.md §5). */
export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  return UserModel.findOne({ email: email.toLowerCase() }).select('+passwordHash').lean();
}
