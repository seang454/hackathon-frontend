import Link from 'next/link';
import { Dashboard } from '@/features/dashboard';
import { SettleOnSection } from './SettleOnSection';

/** Version 1, whole and working, until the other version 2 pages are approved. */
export default function ClassicPage() {
  return (
    <div className="v1-page">
      <Link href="/" className="flex min-h-11 items-center justify-center gap-2 bg-[#0a1b33] px-4 text-center text-sm text-white underline underline-offset-4">
        ទំព័រនេះជាកំណែទី ១ · This page is still version 1. Back to the new Home
      </Link>
      <Dashboard />
      <SettleOnSection />
    </div>
  );
}
