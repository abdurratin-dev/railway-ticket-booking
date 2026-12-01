import type { Metadata } from 'next';
import { ETicket } from '@/features/booking/e-ticket';

interface TicketPageProps {
  params: Promise<{ pnr: string }>;
}

export async function generateMetadata({ params }: TicketPageProps): Promise<Metadata> {
  const { pnr } = await params;
  return { title: `Booking ${decodeURIComponent(pnr).toUpperCase()}` };
}

export default async function TicketPage({ params }: TicketPageProps) {
  const { pnr } = await params;
  return <ETicket pnr={decodeURIComponent(pnr).toUpperCase()} />;
}
