'use client';
import type { Level } from '@/types/domain';
import { LEVELS } from '@/lib/domain/levels';
import { useLanguage } from '@/providers/LanguageProvider';
import { LevelIcon } from '@/components/ui/LevelIcon';

/** Warning level as shape, colour and words. `null` means the data is missing, which is not the same as "No warning". */
export function LevelLabel({ level, className = '' }: { level: Level | null; className?: string }) {
  const { t } = useLanguage();
  if (!level) return <span className={`text-[13px] font-medium text-fg2 ${className}`}>{t.L('No data', 'គ្មានទិន្នន័យ')}</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${className}`} style={{ color: `var(--lvc-${level})` }}>
      <LevelIcon level={level} size={16} className="shrink-0" />
      {t.pick(LEVELS[level])}
    </span>
  );
}
