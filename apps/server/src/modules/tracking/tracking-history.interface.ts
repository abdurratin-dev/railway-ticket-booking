import type { Types } from 'mongoose';

/**
 * Append-only movement log — one row per parcel action (docs/parcel-workflow
 * §2: every transition writes exactly one history row in the same service
 * call). Rows are never updated or deleted (schema hooks enforce it).
 */
export interface ITrackingHistory {
  _id: Types.ObjectId;
  parcelId: Types.ObjectId;
  /** Status AFTER the action (mirrors IParcel.parcelStatus). */
  status: string;
  /** Human-readable place, e.g. branch name or `gateway`. */
  location: string;
  /** Null for actions with no branch (booking, gateway events). */
  branchId: Types.ObjectId | null;
  /** User who performed it — null for system actions (payment IPN). */
  performedBy: Types.ObjectId | null;
  note: string;
  createdAt: Date;
}
