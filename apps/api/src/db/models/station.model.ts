import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/** Station catalog row (API-3 `Station`). */
export interface StationRecord {
  _id: Types.ObjectId;
  code: string;
  name: string;
  city: string;
  createdAt: Date;
  updatedAt: Date;
}

const stationSchema = new Schema<StationRecord>(
  {
    // Uppercase on write so `DHA`/`dha` cannot coexist (case-insensitive code).
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 8 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: true },
);

export type StationDocument = HydratedDocument<StationRecord>;

export const StationModel = model<StationRecord>('Station', stationSchema);
