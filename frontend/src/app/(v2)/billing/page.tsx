import type { Metadata } from 'next';
import { BillingPage } from '@/features/billing/BillingPage';

export const metadata: Metadata = {
  title: 'គម្រោង និងការទូទាត់ · Billing · Weather Forecast Cambodia',
};

export default function Page() {
  return <BillingPage />;
}
