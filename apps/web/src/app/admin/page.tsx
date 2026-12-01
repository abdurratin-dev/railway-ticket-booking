import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/admin-shell';
import { AdminOverview } from '@/features/admin/admin-overview';

export const metadata: Metadata = { title: 'Admin overview' };

export default function AdminPage() {
  return (
    <AdminShell activeId="overview" breadcrumb="Overview">
      <AdminOverview />
    </AdminShell>
  );
}
