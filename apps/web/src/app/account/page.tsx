import type { Metadata } from 'next';
import { AccountHome } from '@/features/account/account-home';

export const metadata: Metadata = { title: 'My account' };

export default function AccountPage() {
  return <AccountHome />;
}
