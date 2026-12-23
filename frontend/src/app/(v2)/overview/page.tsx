import type { Metadata } from 'next';
import { HomePage } from '@/features/home';

export const metadata: Metadata = {
  title: 'ទិដ្ឋភាពទូទៅ · Overview · Weather Forecast Cambodia',
};

export default function OverviewPage() {
  return <HomePage />;
}
