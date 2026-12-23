import type { Metadata } from 'next';
import { LiveRadarPage } from '@/features/radar/LiveRadarPage';

export const metadata: Metadata = {
  title: 'រ៉ាដាផ្ទាល់ · Live Weather Radar · Weather Forecast Cambodia',
};

export default function Page() {
  return <LiveRadarPage />;
}
