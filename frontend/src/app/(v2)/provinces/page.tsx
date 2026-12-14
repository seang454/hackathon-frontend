import type { Metadata } from 'next';
import { ProvincesPage } from '@/features/provinces-page';

export const metadata: Metadata = { title: 'ខេត្ត · Provinces · Weather Forecast Cambodia' };

export default function Page() {
  return <ProvincesPage />;
}
