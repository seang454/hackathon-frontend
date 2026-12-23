import type { Metadata } from 'next';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';

export const metadata: Metadata = {
  title: 'វិភាគទិន្នន័យ · Analytics · Weather Forecast Cambodia',
};

export default function Page() {
  return <AnalyticsPage />;
}
