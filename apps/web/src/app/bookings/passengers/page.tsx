import type { Metadata } from 'next';
import { PassengerForm } from '@/features/booking/passenger-form';

export const metadata: Metadata = { title: 'Passenger details' };

export default function PassengersPage() {
  return <PassengerForm />;
}
