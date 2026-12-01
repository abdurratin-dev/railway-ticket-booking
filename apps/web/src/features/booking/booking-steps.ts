import type { StepItem } from '@/components/ui/stepper';

/** Booking flow stepper (UX-3 §3.4–3.7): Seats → Passengers → Pay → Ticket. */
export const BOOKING_STEPS: StepItem[] = [
  { id: 'seats', label: 'Seats' },
  { id: 'passengers', label: 'Passengers' },
  { id: 'pay', label: 'Pay' },
  { id: 'ticket', label: 'Ticket' },
];
