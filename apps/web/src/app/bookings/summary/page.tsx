import type { Metadata } from 'next';
import { PaymentStep } from '@/features/booking/payment-step';

export const metadata: Metadata = { title: 'Confirm and pay' };

export default function SummaryPage() {
  return <PaymentStep />;
}
