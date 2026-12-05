import { Schema, model } from 'mongoose';
import type { ITrackingHistory } from './tracking-history.interface.js';

const APPEND_ONLY_ERROR =
  'tracking_histories is append-only: updates and deletions are not allowed';

/**
 * tracking_histories — immutable audit log of every parcel movement
 * (brief §8: never edited or deleted; docs/database-schema.md §6).
 *
 * Immutability is enforced at the model level: every update/delete path throws
 * (query middleware, document middleware, and `save` on existing rows).
 * Appends (`create` / `insertMany` / first `save`) always work.
 * Known boundary: raw driver calls and `bulkWrite` bypass these hooks —
 * services must never touch this collection except to append.
 */
const TrackingHistorySchema = new Schema<ITrackingHistory>(
  {
    parcelId: { type: Schema.Types.ObjectId, ref: 'Parcel', required: true },
    status: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    branchId: { type: Schema.Types.ObjectId, ref: 'Branch', default: null },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, default: '', trim: true },
  },
  {
    collection: 'tracking_histories',
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  },
);

// Timeline read: one index covers both `by parcel` and `by parcel, newest first`.
TrackingHistorySchema.index({ parcelId: 1, createdAt: -1 });
// Branch activity audit ("what happened at my branch").
TrackingHistorySchema.index({ branchId: 1 });

// Query-context hooks (Model.updateOne / findOneAndUpdate / deleteMany / …).
// Mongoose runs `updateOne`/`deleteOne` query hooks by default, but excludes
// them from document middleware unless opted in (see below).
const QUERY_BLOCKED_OPERATIONS = [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'findOneAndReplace',
  'replaceOne',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
] as const;

TrackingHistorySchema.pre([...QUERY_BLOCKED_OPERATIONS], function () {
  throw new Error(APPEND_ONLY_ERROR);
});

// Document-context hooks: `doc.updateOne()` / `doc.deleteOne()` do NOT run
// query hooks, so they need an explicit `{ document: true }` registration.
const DOCUMENT_BLOCKED_OPERATIONS = ['updateOne', 'deleteOne'] as const;

TrackingHistorySchema.pre(
  [...DOCUMENT_BLOCKED_OPERATIONS],
  { document: true, query: false },
  function () {
    throw new Error(APPEND_ONLY_ERROR);
  },
);

// Re-saving an existing row would be an update; appends stay allowed.
TrackingHistorySchema.pre('save', function () {
  if (!this.isNew) {
    throw new Error(APPEND_ONLY_ERROR);
  }
});

export const TrackingHistory = model<ITrackingHistory>(
  'TrackingHistory',
  TrackingHistorySchema,
  'tracking_histories',
);
