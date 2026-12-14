import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MapPage } from '@/features/map-page';

export const metadata: Metadata = { title: 'ផែនទី · Map · Weather Forecast Cambodia' };

export default function Page() {
  return (
    <Suspense>
      <MapPage />
    </Suspense>
  );
}
