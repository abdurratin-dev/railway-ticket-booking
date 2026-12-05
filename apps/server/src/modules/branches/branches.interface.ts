import type { Types } from 'mongoose';

export const BRANCH_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type BranchStatus = (typeof BRANCH_STATUSES)[number];

/** A physical courier location. `branchCode` is the human-facing unique key. */
export interface IBranch {
  _id: Types.ObjectId;
  /** Unique, e.g. `DHK-01`. */
  branchCode: string;
  name: string;
  address: string;
  district: string;
  /** Sub-district / thana — brief §6 search + public tracking display. */
  area: string;
  phone: string;
  status: BranchStatus;
  createdAt: Date;
  updatedAt: Date;
}
