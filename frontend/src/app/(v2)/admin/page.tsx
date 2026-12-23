import type { Metadata } from 'next';
import { AdminPage } from '@/features/admin/AdminPage';

export const metadata: Metadata = {
  title: 'គ្រប់គ្រង · Admin · Weather Forecast Cambodia',
};

export default function Page() {
  return <AdminPage />;
}
