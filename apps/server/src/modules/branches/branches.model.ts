import { Schema, model } from 'mongoose';
import { BRANCH_STATUSES, type IBranch } from './branches.interface.js';

/**
 * branches — physical locations. `branchCode` is unique (brief §7.5; also
 * the field the old API module had a bug against — keep the name stable).
 * district/area power brief §6 search and public tracking display.
 */
const BranchSchema = new Schema<IBranch>(
  {
    branchCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    status: { type: String, enum: [...BRANCH_STATUSES], required: true, default: 'ACTIVE' },
  },
  {
    collection: 'branches',
    timestamps: true,
  },
);

BranchSchema.index({ district: 1 });
BranchSchema.index({ area: 1 });

export const Branch = model<IBranch>('Branch', BranchSchema, 'branches');
