import type { Metadata } from 'next';
import { SeatSelection } from '@/features/booking/seat-selection';

export const metadata: Metadata = { title: 'Select seats' };

export default function SeatsPage() {
  return <SeatSelection />;
}
