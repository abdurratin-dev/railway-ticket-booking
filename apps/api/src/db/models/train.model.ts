import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/** One coach of a train's seat map — the train owns its seat map (FR-029). */
export interface TrainCoachRecord {
  coachCode: string;
  class?: string;
  /** Seat codes in layout order (visual layout pending Q-12). */
  seats: string[];
}

/** Train catalog row (API-3 `Train`). */
export interface TrainRecord {
  _id: Types.ObjectId;
  number: string;
  name: string;
  trainType?: string;
  coaches: TrainCoachRecord[];
  createdAt: Date;
  updatedAt: Date;
}

const coachSchema = new Schema<TrainCoachRecord>(
  {
    coachCode: { type: String, required: true, uppercase: true, trim: true, maxlength: 8 },
    class: { type: String, trim: true, maxlength: 50 },
    seats: {
      type: [String],
      required: true,
      validate: {
        validator: (seats: string[]) => seats.length > 0,
        message: 'Each coach needs at least one seat',
      },
    },
  },
  { _id: false },
);

const trainSchema = new Schema<TrainRecord>(
  {
    number: { type: String, required: true, unique: true, trim: true, maxlength: 16 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    trainType: { type: String, trim: true, maxlength: 50 },
    coaches: {
      type: [coachSchema],
      required: true,
      validate: {
        validator: (coaches: TrainCoachRecord[]) => coaches.length > 0,
        message: 'A train needs at least one coach',
      },
    },
  },
  { timestamps: true },
);

export type TrainDocument = HydratedDocument<TrainRecord>;

export const TrainModel = model<TrainRecord>('Train', trainSchema);
