/**
 * API DTOs — the wire shapes documented in docs/04-api (machine-readable
 * source: openapi.yaml). Imported by both apps/web and apps/api so a contract
 * change breaks both sides at compile time (AGENTS.md §4, B-3).
 *
 * Feature DTOs are consumed by the frontend now (mock data is typed with them)
 * and produced by the backend from Phase 1 on.
 */

/** Roles per API-2/API-1 §3 (role model ⏳ Q-02). */
export const USER_ROLES = ['customer', 'staff', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** Account status for admin user management (API-7 §7.3). */
export const USER_STATUSES = ['active', 'disabled'] as const;

export type UserStatus = (typeof USER_STATUSES)[number];

/** Booking state machine (ARC-4 §4.1, ⏳ Q-04). */
export type BookingStatus =
  'pending' | 'confirming' | 'confirmed' | 'failed' | 'expired' | 'cancelled';

/** Seat states, mirrors BR-003. */
export type SeatStatus = 'available' | 'held' | 'booked' | 'out_of_service';

export type PaymentMethod = 'simulated_cash' | 'sslcommerz';

export type PaymentStatus = 'initiated' | 'paid' | 'failed' | 'refunded' | 'refunding';

/** Staff verification verdicts (API-7 §7.9). */
export type VerificationVerdict =
  'VALID' | 'INVALID' | 'CANCELLED' | 'NOT_CONFIRMED' | 'TRIP_MISMATCH';

/** Schedule operating days (API-3 Schedule schema). */
export const DAYS_OF_WEEK = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

/* ------------------------------------------------------------------ */
/* Users & catalog                                                     */
/* ------------------------------------------------------------------ */

/** API-2 shared schema — never exposes password hash or tokens. */
export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

/** API-2 `POST /auth/login` response (openapi TokenResponse). */
export interface TokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  /** Access-token lifetime in seconds. */
  expiresIn: number;
  refreshToken: string;
  user: UserPublic;
}

/** API-2 `POST /auth/refresh` response (openapi RefreshResponse). */
export interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

/** API-7 §7.3 admin user row: `UserPublic` + `status`. */
export interface AdminUser extends UserPublic {
  status: UserStatus;
}

/** API-3 `GET /stations`. */
export interface Station {
  id: string;
  code: string;
  name: string;
  city: string;
}

/** API-3 TrainSummary coach entry (seat-map detail ⏳ Q-12/A-05). */
export interface Coach {
  coachCode: string;
  class?: string;
  seatCount: number;
}

/** API-3 TrainSummary — list row with per-coach seat counts. */
export interface TrainSummary {
  id: string;
  number: string;
  name: string;
  trainType?: string;
  coaches: Coach[];
}

/** Full coach seat map — API-3 `GET /trains/{trainId}` detail coach. */
export interface CoachSeatMap {
  coachCode: string;
  class?: string;
  /** Seat codes in layout order (visual map pending Q-12). */
  seats: string[];
}

/** API-3 `GET /trains/{trainId}` — full train incl. seat map. */
export interface Train {
  id: string;
  number: string;
  name: string;
  trainType?: string;
  coaches: CoachSeatMap[];
}

/** API-3 Schedule stop — `dayOffset` drives "+1 day" arrivals (EC-008). */
export interface ScheduleStop {
  stationCode: string;
  arrivalTime?: string;
  departureTime: string;
  dayOffset: number;
}

/** API-3 `GET /schedules/{scheduleId}`. */
export interface Schedule {
  id: string;
  trainId: string;
  days: DayOfWeek[];
  stops: ScheduleStop[];
  activeFrom: string;
  activeTo: string;
}

/** Fare by travel class — `fareFrom` omitted until Q-13 decides pricing. */
export interface ClassAvailability {
  class: string;
  seatsAvailable: number;
}

/** API-3 SearchResult row (GET /search). */
export interface SearchResult {
  scheduleId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  departureTime: string;
  arrivalTime: string;
  dayOffset: number;
  durationMinutes: number;
  stopsTouched: number;
  seatsAvailable: number;
  classes: ClassAvailability[];
}

/* ------------------------------------------------------------------ */
/* Availability & booking                                              */
/* ------------------------------------------------------------------ */

export interface AvailabilitySeat {
  seat: string;
  status: SeatStatus;
}

export interface AvailabilityCoach {
  coachCode: string;
  seats: AvailabilitySeat[];
}

/** API-3 `GET /seats/availability` (advisory — POST /bookings re-checks). */
export interface Availability {
  trainId: string;
  date: string;
  origin: string;
  destination: string;
  holdExpiresInMinutes: number;
  coaches: AvailabilityCoach[];
}

export interface SeatRef {
  coachCode: string;
  seat: string;
}

export interface Passenger extends SeatRef {
  name: string;
}

/** Fare snapshot (BR-008 — server-authoritative). */
export interface Fare {
  amount: number;
  currency: string;
}

/** Booking journey segment (API-4 Booking schema). */
export interface Journey {
  origin: string;
  destination: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  dayOffset: number;
}

/** Booking payment summary (API-4). */
export interface BookingPayment {
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
}

export interface CancellationInfo {
  cancelledAt: string;
  reason?: string;
  refundAmount: Fare;
}

/** API-4 `GET /bookings/{pnr}`. */
export interface Booking {
  pnr: string;
  status: BookingStatus;
  train: { id: string; number: string; name: string };
  journey: Journey;
  seats: SeatRef[];
  passengers: Passenger[];
  fare: Fare;
  payment: BookingPayment | null;
  holdExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  cancellation: CancellationInfo | null;
}

/** API-4 `GET /bookings` row. */
export interface BookingSummary {
  pnr: string;
  status: BookingStatus;
  trainNumber: string;
  date: string;
  origin: string;
  destination: string;
  seatCount: number;
  totalAmount: number;
  currency: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Payment, ticket, cancellation                                       */
/* ------------------------------------------------------------------ */

/** API-5 Payment schema. */
export interface Payment {
  id: string;
  pnr: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
  gatewayRef?: string;
  createdAt: string;
  paidAt?: string;
  failureReason?: string;
}

/** API-6 `GET /bookings/{pnr}/ticket`. */
export interface Ticket {
  pnr: string;
  status: BookingStatus;
  train: { number: string; name: string };
  journey: Journey;
  passengers: Passenger[];
  fare: Fare;
  qr: { payload: string; format: 'text' | 'json' };
  issuedAt: string;
}

/** API-6 cancellation preview — `allowed: false` still returns 200 + reason. */
export interface CancellationEstimate {
  allowed: boolean;
  cutoffAt: string | null;
  fee: Fare | null;
  refundAmount: Fare | null;
  reason?: string;
}

/* ------------------------------------------------------------------ */
/* Staff verification (API-7 §7.9)                                     */
/* ------------------------------------------------------------------ */

export interface VerificationTrip {
  trainNumber: string;
  date: string;
  origin: string;
  destination: string;
}

export interface VerificationResult {
  verdict: VerificationVerdict;
  pnr: string | null;
  checkedAt: string;
  trip: VerificationTrip | null;
  passengers: Passenger[] | null;
  message: string;
}

/* ------------------------------------------------------------------ */
/* Envelopes                                                           */
/* ------------------------------------------------------------------ */

export interface PageMeta {
  total: number;
  limit: number;
  offset: number;
}

/** List envelope (API-1 §5). */
export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

/** Error envelope (API-1 §6) — `code` is one of ERROR_CODES. */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; issue: string }>;
  };
}
