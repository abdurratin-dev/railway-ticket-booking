import type { Types } from 'mongoose';

export const PAYMENT_STATUSES = ['PENDING', 'SUCCESS', 'FAILED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * One row per payment attempt (audit trail). The parcel's payment of record
 * is its single SUCCESS row — enforced by a partial unique index.
 */
export interface IPayment {
  _id: Types.ObjectId;
  parcelId: Types.ObjectId;
  customerId: Types.ObjectId;
  /** Gateway transaction id — null until the gateway issues one. */
  transactionId: string | null;
  amount: number;
  /** ISO-4217 code, e.g. `BDT`. */
  currency: string;
  /** Free-text method label, e.g. `SSLCommerz`, `COD`. */
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  /** Raw gateway response (IPN/validator payload) for audit & reconciliation. */
  gatewayResponse: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}
