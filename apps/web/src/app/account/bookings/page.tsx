import type { Metadata } from 'next';
import { BookingHistory } from '@/features/account/booking-history';

export const metadata: Metadata = { title: 'My bookings' };

export default function AccountBookingsPage() {
  return <BookingHistory />;
}
