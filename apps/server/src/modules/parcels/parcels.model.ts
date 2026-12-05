import { Schema, model } from 'mongoose';
import {
  PARCEL_PAYMENT_STATUSES,
  PARCEL_STATUSES,
  PAYMENT_TYPES,
  type IContactAddress,
  type IParcel,
} from './parcels.interface.js';

/** Embedded sender/receiver address (rule 10: embedded schema, no _id). */
const ContactAddressSchema = new Schema<IContactAddress>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
  },
  { _id: false },
);

/**
 * parcels — the core collection. Money fields are snapshots taken at
 * booking; `parcelStatus` follows the state machine in
 * docs/parcel-workflow.md; `paymentStatus` is the denormalized payment
 * state for dashboards (the payments collection keeps the audit trail).
 */
const ParcelSchema = new Schema<IParcel>(
  {
    trackingId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: ContactAddressSchema, required: true },
    receiver: { type: ContactAddressSchema, required: true },
    originBranchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    destinationBranchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    currentBranchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    weight: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => value > 0,
        message: 'weight must be greater than 0',
      },
    },
    declaredValue: { type: Number, required: true, default: 0, min: 0 },
    deliveryInstructions: { type: String, default: '', trim: true },
    parcelStatus: {
      type: String,
      enum: [...PARCEL_STATUSES],
      required: true,
      default: 'BOOKED',
    },
    paymentType: { type: String, enum: [...PAYMENT_TYPES], required: true },
    deliveryCharge: { type: Number, required: true, min: 0 },
    codAmount: { type: Number, required: true, default: 0, min: 0 },
    totalPayable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (this: unknown, value: number): boolean {
          const { deliveryCharge, codAmount } = this as {
            deliveryCharge: number;
            codAmount: number;
          };
          return Math.abs(value - (deliveryCharge + codAmount)) < 1e-6;
        },
        message: 'totalPayable must equal deliveryCharge + codAmount',
      },
    },
    paymentStatus: {
      type: String,
      enum: [...PARCEL_PAYMENT_STATUSES],
      required: true,
      default: 'UNPAID',
    },
    // Nullable (docs deviation 4.4): public tracking shows an estimate once
    // the SLA computation exists (arch #1).
    estimatedDeliveryAt: { type: Date, default: null },
    // Set when a delivery attempt fails (workflow T7). The "required iff
    // FAILED" rule is service-enforced (docs deviation 4.6).
    failureReason: { type: String, default: null, trim: true },
  },
  {
    collection: 'parcels',
    timestamps: true,
  },
);

// Query plans mirror docs/parcel-workflow.md §3 (branch dashboards) and
// api-planning §3 (customer lists) + admin status filters.
ParcelSchema.index({ customerId: 1, createdAt: -1 });
ParcelSchema.index({ originBranchId: 1, parcelStatus: 1 });
ParcelSchema.index({ destinationBranchId: 1, parcelStatus: 1 });
ParcelSchema.index({ currentBranchId: 1, parcelStatus: 1 });
ParcelSchema.index({ parcelStatus: 1 });

export const Parcel = model<IParcel>('Parcel', ParcelSchema, 'parcels');
