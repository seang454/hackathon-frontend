import type { Metadata } from 'next';
import { AboutPage } from '@/features/about-page';

export const metadata: Metadata = { title: 'អំពីទិន្នន័យ · About the data · Weather Forecast Cambodia' };

export default function Page() {
  return <AboutPage />;
}
