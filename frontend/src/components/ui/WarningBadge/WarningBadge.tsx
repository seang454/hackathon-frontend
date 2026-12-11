'use client';
import type { Level } from '@/types/domain';
import { LEVELS } from '@/lib/domain/levels';
import { useLanguage } from '@/providers/LanguageProvider';
import { LevelIcon } from '../LevelIcon';

/** Warning level shown with colour, shape and words, never colour alone. */
export function WarningBadge({ level, size = 'md', onDark = false }: { level: Level; size?: 'sm' | 'md'; onDark?: boolean }) {
  const { t } = useLanguage();
  const info = LEVELS[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      } ${onDark ? 'bg-white/95' : ''}`}
      style={onDark ? { color: level === 'yellow' ? '#4a3800' : info.color } : { background: info.tint, color: level === 'yellow' ? '#4a3800' : info.color }}
    >
      <LevelIcon level={level} size={size === 'sm' ? 14 : 16} />
      {t.L(info.en, info.kh)}
    </span>
  );
}
