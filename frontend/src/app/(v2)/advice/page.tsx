import type { Metadata } from 'next';
import { AdvicePage } from '@/features/advice-page';

export const metadata: Metadata = { title: 'ដំបូន្មាន · Advice · Weather Forecast Cambodia' };

export default function Page() {
  return <AdvicePage />;
}
