import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { DAYS_OF_WEEK, type DayOfWeek } from '@railway/contracts';

/** One stop of a schedule's route (API-3 `ScheduleStop`). */
export interface ScheduleStopRecord {
  stationCode: string;
  /** Absent = departure-only stop (origin/through services). */
  arrivalTime?: string;
  departureTime: string;
  /** Days after the departure day (EC-008 "+1 day" arrivals). */
  dayOffset: number;
}

/**
 * Schedule: recurring runs for a train over a date range (FR-030).
 * The ordered `stops` are the train's *route* — there is no separate
 * route resource in the approved API contract (see API-3/API-7).
 */
export interface ScheduleRecord {
  _id: Types.ObjectId;
  trainId: Types.ObjectId;
  days: DayOfWeek[];
  stops: ScheduleStopRecord[];
  activeFrom: Date;
  activeTo: Date;
  createdAt: Date;
  updatedAt: Date;
}

const stopSchema = new Schema<ScheduleStopRecord>(
  {
    stationCode: { type: String, required: true, uppercase: true, trim: true, maxlength: 8 },
    arrivalTime: { type: String, match: /^([01][0-9]|2[0-3]):[0-5][0-9]$/ },
    departureTime: {
      type: String,
      required: true,
      match: /^([01][0-9]|2[0-3]):[0-5][0-9]$/,
    },
    dayOffset: { type: Number, required: true, default: 0, min: 0 },
  },
  { _id: false },
);

const scheduleSchema = new Schema<ScheduleRecord>(
  {
    trainId: { type: Schema.Types.ObjectId, ref: 'Train', required: true, index: true },
    days: { type: [String], enum: [...DAYS_OF_WEEK], required: true },
    stops: {
      type: [stopSchema],
      required: true,
      validate: {
        validator: (stops: ScheduleStopRecord[]) => stops.length >= 2,
        message: 'A route needs at least two stops',
      },
    },
    activeFrom: { type: Date, required: true },
    activeTo: { type: Date, required: true },
  },
  { timestamps: true },
);

// Supports the station-in-use check on delete (API-7 §7.1 BR-026 pattern).
scheduleSchema.index({ 'stops.stationCode': 1 });

export type ScheduleDocument = HydratedDocument<ScheduleRecord>;

export const ScheduleModel = model<ScheduleRecord>('Schedule', scheduleSchema);
