'use client';
import { useState } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { levelRank } from '@/lib/domain/areaLevel';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { IconChevronRight } from '@/components/ui/Icons';
import type { Level, Bilingual } from '@/types/domain';

export interface Area extends Bilingual {
  code: string;
  level: Level | null;
}

const SHORT = 6;

/** Every area the map can open, most serious first. The keyboard and large-target way to use the map. */
export function AreaList({ areas, onPick, onHover }: { areas: Area[]; onPick: (code: string) => void; onHover: (code: string | null) => void }) {
  const { t } = useLanguage();
  const [all, setAll] = useState(false);
  const sorted = areas.slice().sort((a, b) => levelRank(b.level) - levelRank(a.level) || t.pick(a).localeCompare(t.pick(b), t.lang === 'kh' ? 'km' : 'en'));
  return (
    <>
      <ul className="divide-y divide-hair">
        {(all ? sorted : sorted.slice(0, SHORT)).map((a) => (
          <li key={a.code}>
            <button
              type="button"
              onClick={() => onPick(a.code)}
              onPointerEnter={() => onHover(a.code)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(a.code)}
              onBlur={() => onHover(null)}
              className="-mx-2 flex min-h-12 w-[calc(100%+16px)] items-center gap-3 rounded-xl px-2 text-left text-[15px] font-medium hover:bg-well"
            >
              <span className="min-w-0 flex-1 leading-snug">{t.pick(a)}</span>
              <LevelLabel level={a.level} />
              <IconChevronRight size={16} className="shrink-0 text-fg2" />
            </button>
          </li>
        ))}
      </ul>
      {areas.length > SHORT && (
        <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="v2-press -mx-2 mt-1 min-h-11 rounded-xl px-2 text-[15px] font-semibold text-accent">
          {all ? t.L('Show fewer', 'បង្ហាញតិចវិញ') : t.L(`Show all ${areas.length}`, `បង្ហាញទាំង ${t.digits(areas.length)}`)}
        </button>
      )}
    </>
  );
}
