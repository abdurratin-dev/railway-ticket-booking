import { Schema, model } from 'mongoose';
import { PAYMENT_STATUSES, type IPayment } from './payments.interface.js';

/**
 * payments — one row per attempt. Integrity (partial unique indexes):
 * - one SUCCESS row per parcel → a parcel can never be paid twice online
 *   nor recorded twice as COD (brief §9; docs §2 integrity indexes);
 * - one row ever per gateway transactionId (any status) → idempotent IPN
 *   handling: a replayed callback can never double-record a payment;
 * Failed/pending attempts stay for audit (unique constraints skip them).
 */
const PaymentSchema = new Schema<IPayment>(
  {
    parcelId: { type: Schema.Types.ObjectId, ref: 'Parcel', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    transactionId: {
      type: String,
      default: null,
      trim: true,
      validate: {
        validator: (value: string | null) => value == null || value.length > 0,
        message: 'transactionId must be a non-empty string when set',
      },
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'BDT', trim: true, uppercase: true },
    paymentMethod: { type: String, required: true, trim: true },
    paymentStatus: {
      type: String,
      enum: [...PAYMENT_STATUSES],
      required: true,
      default: 'PENDING',
    },
    gatewayResponse: { type: Schema.Types.Mixed, default: null },
  },
  {
    collection: 'payments',
    timestamps: true,
  },
);

PaymentSchema.index({ parcelId: 1 });
PaymentSchema.index({ customerId: 1, createdAt: -1 });
PaymentSchema.index({ paymentStatus: 1 });
// Explicit name required: same key pattern as the plain parcelId index above,
// and MongoDB rejects colliding auto-generated names (IndexKeySpecsConflict).
PaymentSchema.index(
  { parcelId: 1 },
  {
    name: 'parcelId_one_success',
    unique: true,
    partialFilterExpression: { paymentStatus: 'SUCCESS' },
  },
);
// Idempotency (docs §3): one row ever per gateway transaction — a replayed
// IPN/callback can never insert a second row for the same transactionId.
// Partial ($type: 'string') skips nulls while attempts are still pending.
PaymentSchema.index(
  { transactionId: 1 },
  { unique: true, partialFilterExpression: { transactionId: { $type: 'string' } } },
);

export const Payment = model<IPayment>('Payment', PaymentSchema, 'payments');
