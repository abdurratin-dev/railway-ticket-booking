import type { Metadata } from 'next';
import { VerifyTool } from '@/features/staff/verify-tool';

export const metadata: Metadata = { title: 'Verify ticket' };

export default function StaffVerifyPage() {
  return <VerifyTool />;
}
