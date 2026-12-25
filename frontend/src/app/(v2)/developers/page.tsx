import type { Metadata } from 'next';
import { DevelopersPage } from '@/features/developers/DevelopersPage';

export const metadata: Metadata = { title: 'API សម្រាប់អ្នកអភិវឌ្ឍន៍ · Developer API · Weather Forecast Cambodia' };

export default function Page() {
  return <DevelopersPage />;
}
