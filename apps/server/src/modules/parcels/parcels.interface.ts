import type { Types } from 'mongoose';

export const PARCEL_STATUSES = [
  'BOOKED',
  'RECEIVED_AT_ORIGIN',
  'IN_TRANSIT',
  'RECEIVED_AT_DESTINATION',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'FAILED',
  'CANCELLED',
] as const;
export type ParcelStatus = (typeof PARCEL_STATUSES)[number];

export const PAYMENT_TYPES = ['PREPAID', 'COD'] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

/** Payment state denormalized onto the parcel (single source for dashboards). */
export const PARCEL_PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'UNPAID'] as const;
export type ParcelPaymentStatus = (typeof PARCEL_PAYMENT_STATUSES)[number];

/**
 * Embedded contact snapshot — plain values, never a ref: branch staff may
 * correct them later without rewriting history (docs/database-schema.md §2).
 * Same shape for sender and receiver (rule: embedded schema).
 */
export interface IContactAddress {
  name: string;
  phone: string;
  address: string;
  district: string;
  area: string;
}

export interface IParcel {
  _id: Types.ObjectId;
  /** Unique, generated at booking (`PRCL-<year>-<6 chars>`). */
  trackingId: string;
  customerId: Types.ObjectId;
  sender: IContactAddress;
  receiver: IContactAddress;
  originBranchId: Types.ObjectId;
  destinationBranchId: Types.ObjectId;
  /** Physical location of the parcel right now (= origin at booking). */
  currentBranchId: Types.ObjectId;
  category: string;
  description: string;
  /** Kilograms. */
  weight: number;
  /** Declared goods value (insurance/handling) — 0 when not declared. */
  declaredValue: number;
  deliveryInstructions: string;
  parcelStatus: ParcelStatus;
  paymentType: PaymentType;
  /** Price snapshot at booking — never recomputed later. */
  deliveryCharge: number;
  /** COD goods amount — 0 for prepaid parcels. */
  codAmount: number;
  /** deliveryCharge + codAmount (schema-validated). */
  totalPayable: number;
  paymentStatus: ParcelPaymentStatus;
  /** Nullable — public tracking shows an estimate (docs §4.4 deviation). */
  estimatedDeliveryAt: Date | null;
  /** Required iff parcelStatus = FAILED — service-enforced rule (docs §4.6). */
  failureReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}
