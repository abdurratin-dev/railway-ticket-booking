import { redirect } from 'next/navigation';

/**
 * Docs (UX-3 §3.8) named this route `/account/my-bookings`; the header and
 * app structure settled on `/account/bookings`. Keep the documented URL
 * working as a redirect instead of a dead link.
 */
export default function LegacyBookingsPage() {
  redirect('/account/bookings');
}
