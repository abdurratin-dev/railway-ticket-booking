import type {
  Booking,
  DayOfWeek,
  Passenger,
  Station,
  TrainSummary,
  UserPublic,
} from '@railway/contracts';
import { addDaysISO, todayISO } from '@/lib/format';
import { MOCK_CONFIG } from './config';

/**
 * Mock catalog + seed data (FR: "mock data only" — no backend calls).
 * Dates are derived from *today* at first use so the demo never goes stale.
 */

export const STATIONS: Station[] = [
  // Origin/destination cities
  { id: 'stn_dha', code: 'DHA', name: 'Dhaka', city: 'Dhaka' },
  { id: 'stn_ctg', code: 'CTG', name: 'Chittagong', city: 'Chattogram' },
  { id: 'stn_syl', code: 'SYL', name: 'Sylhet', city: 'Sylhet' },
  { id: 'stn_khl', code: 'KHL', name: 'Khulna', city: 'Khulna' },
  { id: 'stn_jash', code: 'JASH', name: 'Jashore', city: 'Jashore' },
  { id: 'stn_rang', code: 'RANG', name: 'Rangpur', city: 'Rangpur' },
  { id: 'stn_cox', code: 'COX', name: "Cox's Bazar", city: "Cox's Bazar" },
  { id: 'stn_raj', code: 'RAJ', name: 'Rajshahi', city: 'Rajshahi' },
  // Intermediate stops (displayed in schedules)
  { id: 'stn_fen', code: 'FEN', name: 'Feni', city: 'Feni' },
  { id: 'stn_cla', code: 'CLA', name: 'Cumilla', city: 'Cumilla' },
  { id: 'stn_bcl', code: 'BCL', name: 'Brahmanbaria', city: 'Brahmanbaria' },
  { id: 'stn_bha', code: 'BHA', name: 'Bhairab Bazar', city: 'Bhairab' },
  { id: 'stn_akh', code: 'AKH', name: 'Akhaura Jn', city: 'Akhaura' },
  { id: 'stn_sht', code: 'SHT', name: 'Shaistaganj Jn', city: 'Habiganj' },
  { id: 'stn_far', code: 'FAR', name: 'Faridpur', city: 'Faridpur' },
  { id: 'stn_cha', code: 'CHA', name: 'Chakaria', city: 'Cox’s Bazar' },
  { id: 'stn_snd', code: 'SND', name: 'Saidpur', city: 'Nilphamari' },
];

const ALL_DAYS: DayOfWeek[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export const TRAINS: TrainSummary[] = [
  {
    id: 'trn_1230',
    number: '1230',
    name: 'Express Blue',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'AC', seatCount: 40 },
      { coachCode: 'C', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'D', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_1210',
    number: '1210',
    name: 'Subarna Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'C', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_1229',
    number: '1229',
    name: 'Express Blue',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'AC', seatCount: 40 },
      { coachCode: 'C', class: 'Sleeper', seatCount: 40 },
    ],
  },
  {
    id: 'trn_1209',
    number: '1209',
    name: 'Subarna Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'C', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_701',
    number: '701',
    name: 'Parjatak Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'AC', seatCount: 40 },
      { coachCode: 'C', class: 'Sleeper', seatCount: 40 },
    ],
  },
  {
    id: 'trn_702',
    number: '702',
    name: 'Parjatak Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'AC', seatCount: 40 },
      { coachCode: 'C', class: 'Sleeper', seatCount: 40 },
    ],
  },
  {
    id: 'trn_757',
    number: '757',
    name: 'Sundarban Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'C', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_758',
    number: '758',
    name: 'Sundarban Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'C', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_811',
    number: '811',
    name: "Cox's Bazar Express",
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'AC', seatCount: 40 },
      { coachCode: 'C', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_753',
    number: '753',
    name: 'Ekota Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'C', class: 'AC', seatCount: 40 },
    ],
  },
  {
    id: 'trn_810',
    number: '810',
    name: 'Benapole Express',
    trainType: 'Express',
    coaches: [
      { coachCode: 'A', class: 'Sleeper', seatCount: 40 },
      { coachCode: 'B', class: 'AC', seatCount: 40 },
    ],
  },
];

/** A route stop: `dep` always present, `arr` only for intermediate/terminal stops.
 *  Terminal stops mirror `arr` into `dep` because the API-3 `ScheduleStop`
 *  schema requires `departureTime` on every stop (display never shows it). */
export interface RouteStop {
  code: string;
  arr?: string;
  dep: string;
  dayOffset: number;
}

/** Full-day route pattern (schedule) backing one train's service. */
export interface RouteTemplate {
  scheduleId: string;
  trainId: string;
  days: DayOfWeek[];
  stops: RouteStop[];
  activeFrom: string;
  activeTo: string;
}

export const ROUTES: RouteTemplate[] = [
  {
    scheduleId: 'sch_1230_dha_ctg',
    trainId: 'trn_1230',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '14:35', dayOffset: 0 },
      { code: 'FEN', arr: '17:10', dep: '17:15', dayOffset: 0 },
      { code: 'CLA', arr: '18:05', dep: '18:10', dayOffset: 0 },
      { code: 'CTG', arr: '18:55', dep: '18:55', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_1210_dha_ctg',
    trainId: 'trn_1210',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '07:00', dayOffset: 0 },
      { code: 'BCL', arr: '08:20', dep: '08:25', dayOffset: 0 },
      { code: 'FEN', arr: '09:30', dep: '09:35', dayOffset: 0 },
      { code: 'CTG', arr: '11:40', dep: '11:40', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_1229_ctg_dha',
    trainId: 'trn_1229',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'CTG', dep: '08:30', dayOffset: 0 },
      { code: 'CLA', arr: '10:05', dep: '10:10', dayOffset: 0 },
      { code: 'FEN', arr: '11:00', dep: '11:05', dayOffset: 0 },
      { code: 'DHA', arr: '13:40', dep: '13:40', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_1209_ctg_dha',
    trainId: 'trn_1209',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'CTG', dep: '16:00', dayOffset: 0 },
      { code: 'FEN', arr: '18:15', dep: '18:20', dayOffset: 0 },
      { code: 'DHA', arr: '21:10', dep: '21:10', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_701_dha_syl',
    trainId: 'trn_701',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '20:30', dayOffset: 0 },
      { code: 'BHA', arr: '22:05', dep: '22:10', dayOffset: 0 },
      { code: 'AKH', arr: '23:40', dep: '23:45', dayOffset: 0 },
      { code: 'SHT', arr: '03:10', dep: '03:15', dayOffset: 1 },
      { code: 'SYL', arr: '04:30', dep: '04:30', dayOffset: 1 },
    ],
  },
  {
    scheduleId: 'sch_702_syl_dha',
    trainId: 'trn_702',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'SYL', dep: '22:15', dayOffset: 0 },
      { code: 'SHT', arr: '01:40', dep: '01:45', dayOffset: 1 },
      { code: 'AKH', arr: '03:05', dep: '03:10', dayOffset: 1 },
      { code: 'BHA', arr: '04:35', dep: '04:40', dayOffset: 1 },
      { code: 'DHA', arr: '06:10', dep: '06:10', dayOffset: 1 },
    ],
  },
  {
    scheduleId: 'sch_757_dha_khl',
    trainId: 'trn_757',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '06:30', dayOffset: 0 },
      { code: 'FAR', arr: '08:35', dep: '08:40', dayOffset: 0 },
      { code: 'JASH', arr: '11:40', dep: '11:50', dayOffset: 0 },
      { code: 'KHL', arr: '13:20', dep: '13:20', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_758_khl_dha',
    trainId: 'trn_758',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'KHL', dep: '15:00', dayOffset: 0 },
      { code: 'JASH', arr: '16:40', dep: '16:50', dayOffset: 0 },
      { code: 'FAR', arr: '19:55', dep: '20:00', dayOffset: 0 },
      { code: 'DHA', arr: '22:10', dep: '22:10', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_811_dha_cox',
    trainId: 'trn_811',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '22:30', dayOffset: 0 },
      { code: 'CTG', arr: '01:50', dep: '02:00', dayOffset: 1 },
      { code: 'CHA', arr: '05:10', dep: '05:15', dayOffset: 1 },
      { code: 'COX', arr: '06:40', dep: '06:40', dayOffset: 1 },
    ],
  },
  {
    scheduleId: 'sch_753_dha_rang',
    trainId: 'trn_753',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '06:45', dayOffset: 0 },
      { code: 'SND', arr: '09:40', dep: '09:45', dayOffset: 0 },
      { code: 'RANG', arr: '11:55', dep: '11:55', dayOffset: 0 },
    ],
  },
  {
    scheduleId: 'sch_810_dha_jash',
    trainId: 'trn_810',
    days: ALL_DAYS,
    activeFrom: '2026-01-01',
    activeTo: '2027-12-31',
    stops: [
      { code: 'DHA', dep: '18:30', dayOffset: 0 },
      { code: 'FAR', arr: '20:40', dep: '20:45', dayOffset: 0 },
      { code: 'JASH', arr: '00:10', dep: '00:10', dayOffset: 1 },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function findStation(code: string): Station | undefined {
  return STATIONS.find((s) => s.code === code);
}

/** `Dhaka (DHA)` — falls back to the bare code for unknown stations. */
export function stationLabel(code: string): string {
  const station = findStation(code);
  return station ? `${station.name} (${station.code})` : code;
}

export function findTrain(trainId: string): TrainSummary | undefined {
  return TRAINS.find((t) => t.id === trainId);
}

export function routesForTrain(trainId: string): RouteTemplate[] {
  return ROUTES.filter((r) => r.trainId === trainId);
}

/* ------------------------------------------------------------------ */
/* Seed bookings (demo customer's account)                             */
/* ------------------------------------------------------------------ */

function seedPassenger(name: string, coachCode: string, seat: string): Passenger {
  return { name, coachCode, seat };
}

function buildSeedBookings(): Booking[] {
  const today = todayISO();
  const now = Date.now();
  const iso = (offsetDays: number, hour = 10): string =>
    new Date(new Date(`${addDaysISO(today, offsetDays)}T${String(hour).padStart(2, '0')}:00:00`).getTime()).toISOString();

  const commonTrain = { id: 'trn_1230', number: '1230', name: 'Express Blue' };

  const confirmed: Booking = {
    pnr: 'XR7K2M9Q',
    status: 'confirmed',
    train: commonTrain,
    journey: {
      origin: 'DHA',
      destination: 'CTG',
      date: addDaysISO(today, 15),
      departureTime: '14:35',
      arrivalTime: '18:55',
      dayOffset: 0,
    },
    seats: [
      { coachCode: 'A', seat: '12' },
      { coachCode: 'A', seat: '13' },
    ],
    passengers: [
      seedPassenger('Md Rahman', 'A', '12'),
      seedPassenger('Fatema Akter', 'A', '13'),
    ],
    fare: { amount: 1300, currency: MOCK_CONFIG.currency },
    payment: {
      method: 'simulated_cash',
      status: 'paid',
      amount: 1300,
      currency: MOCK_CONFIG.currency,
    },
    holdExpiresAt: null,
    createdAt: iso(-2),
    updatedAt: iso(-2),
    cancellation: null,
  };

  // Departure within the cancellation cutoff → cancel is blocked (AC-023 demo).
  const imminent: Booking = {
    pnr: 'CLS2DAY',
    status: 'confirmed',
    train: commonTrain,
    journey: {
      origin: 'DHA',
      destination: 'CTG',
      date: addDaysISO(today, 1),
      departureTime: '14:35',
      arrivalTime: '18:55',
      dayOffset: 0,
    },
    seats: [{ coachCode: 'B', seat: '3' }],
    passengers: [seedPassenger('Md Rahman', 'B', '3')],
    fare: { amount: 950, currency: MOCK_CONFIG.currency },
    payment: {
      method: 'simulated_cash',
      status: 'paid',
      amount: 950,
      currency: MOCK_CONFIG.currency,
    },
    holdExpiresAt: null,
    createdAt: iso(0, 9),
    updatedAt: iso(0, 9),
    cancellation: null,
  };

  const cancelled: Booking = {
    pnr: 'AB3P9L2X',
    status: 'cancelled',
    train: { id: 'trn_701', number: '701', name: 'Parjatak Express' },
    journey: {
      origin: 'DHA',
      destination: 'SYL',
      date: addDaysISO(today, -28),
      departureTime: '20:30',
      arrivalTime: '04:30',
      dayOffset: 1,
    },
    seats: [{ coachCode: 'C', seat: '21' }],
    passengers: [seedPassenger('Md Rahman', 'C', '21')],
    fare: { amount: 800, currency: MOCK_CONFIG.currency },
    payment: {
      method: 'simulated_cash',
      status: 'paid',
      amount: 800,
      currency: MOCK_CONFIG.currency,
    },
    holdExpiresAt: null,
    createdAt: iso(-40, 12),
    updatedAt: iso(0, 14),
    cancellation: {
      cancelledAt: iso(0, 14),
      reason: 'Plans changed',
      refundAmount: { amount: 720, currency: MOCK_CONFIG.currency },
    },
  };

  // Unpaid booking whose hold is ticking (AC-009 demo when it expires).
  const pending: Booking = {
    pnr: 'PNR7P3ND',
    status: 'pending',
    train: commonTrain,
    journey: {
      origin: 'DHA',
      destination: 'CTG',
      date: addDaysISO(today, 5),
      departureTime: '14:35',
      arrivalTime: '18:55',
      dayOffset: 0,
    },
    seats: [{ coachCode: 'C', seat: '20' }],
    passengers: [seedPassenger('Md Rahman', 'C', '20')],
    fare: { amount: 650, currency: MOCK_CONFIG.currency },
    payment: null,
    holdExpiresAt: new Date(now + 7 * 60 * 1000).toISOString(),
    createdAt: iso(0, 11),
    updatedAt: iso(0, 11),
    cancellation: null,
  };

  return [confirmed, imminent, cancelled, pending];
}

/* ------------------------------------------------------------------ */
/* Demo accounts (mock auth — no backend)                              */
/* ------------------------------------------------------------------ */

export interface DemoAccount {
  email: string;
  password: string;
  user: UserPublic;
}

/**
 * Sign-in hints shown on the login page (mock session only — the real auth
 * endpoints arrive with the backend phase; ⏳ Q-03/D4).
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'customer@demo.railway',
    password: 'demo1234',
    user: {
      id: 'usr_customer',
      name: 'Md Rahman',
      email: 'customer@demo.railway',
      role: 'customer',
      createdAt: new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString(),
    },
  },
  {
    email: 'staff@demo.railway',
    password: 'demo1234',
    user: {
      id: 'usr_staff',
      name: 'Station Master',
      email: 'staff@demo.railway',
      role: 'staff',
      createdAt: new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString(),
    },
  },
  {
    email: 'admin@demo.railway',
    password: 'demo1234',
    user: {
      id: 'usr_admin',
      name: 'Admin User',
      email: 'admin@demo.railway',
      role: 'admin',
      createdAt: new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString(),
    },
  },
];

export { buildSeedBookings };
