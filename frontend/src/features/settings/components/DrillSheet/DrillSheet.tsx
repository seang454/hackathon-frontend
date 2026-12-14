'use client';
import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';
import { Sheet } from '@/components/ui/Sheet';
import { DrillPicker } from '../DrillPicker';

export function DrillSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  return (
    <Sheet open={open} onClose={onClose} title={t.L('Storm and heat drills', 'សមយុទ្ធព្យុះ និងកម្ដៅ')}>
      <div className="rounded-2xl bg-surface p-4">
        <DrillPicker />
        <Link href="/" onClick={onClose} className="v2-press mt-4 flex min-h-12 w-full items-center justify-center rounded-2xl bg-accent text-[16px] font-semibold text-on-accent">
          {t.L('Show Home', 'បង្ហាញទំព័រដើម')}
        </Link>
      </div>
    </Sheet>
  );
}
