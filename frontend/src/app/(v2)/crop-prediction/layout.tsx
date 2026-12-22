import type { Metadata } from 'next';

// page.tsx is a client component and cannot export metadata, so the tab title lives here.
export const metadata: Metadata = { title: 'ទិន្នផលដំណាំ · Crop yield · Weather Forecast Cambodia' };

export default function CropPredictionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
