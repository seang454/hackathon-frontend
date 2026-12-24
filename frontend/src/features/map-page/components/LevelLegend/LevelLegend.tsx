'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { LEVELS } from '@/lib/domain/levels';
import type { LevelCounts } from '@/lib/domain/areaLevel';
import type { Level } from '@/types/domain';

const ORDER: Level[] = ['red', 'orange', 'yellow', 'green'];

/** What each map colour means, with how many areas have it. */
export function LevelLegend({ counts, of, shapes = false }: { counts: LevelCounts | null; of: string; shapes?: boolean }) {
  const { t } = useLanguage();
  return (
    <div>
      <h3 className="text-[14px] font-medium leading-relaxed text-fg2">{of}</h3>
      <ul className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 lg:grid-cols-2">
        {ORDER.map((l) => (
          <li key={l} className="flex min-h-8 items-center gap-2 text-[14px]">
            <span aria-hidden="true" className="h-5 w-7 shrink-0 rounded-full ring-1 ring-fg/15" style={{ background: `var(--map-${l})` }} />
            <LevelIcon level={l} size={16} className="shrink-0" />
            <span className="leading-snug">{t.pick(LEVELS[l])}</span>
            {counts && <span className="ml-auto font-semibold tabular-nums">{t.num(counts[l])}</span>}
          </li>
        ))}
        <li className="flex min-h-8 items-center gap-2 text-[14px]">
          <span aria-hidden="true" className="h-5 w-7 shrink-0 rounded-full ring-1 ring-fg/15" style={{ background: 'repeating-linear-gradient(135deg, var(--map-none) 0 4px, var(--map-none2) 4px 6px)' }} />
          <span className="leading-snug">{t.L('No data', 'គ្មានទិន្នន័យ')}</span>
          {counts && <span className="ml-auto font-semibold tabular-nums">{t.num(counts.none)}</span>}
        </li>
      </ul>
      {shapes && <p className="mt-1.5 text-[13px] leading-relaxed text-fg2">{t.L('Dashed circle: the place is approximate. Plain grey: no commune boundary on record.', 'រង្វង់ដាច់ៗ៖ ទីតាំងប្រហាក់ប្រហែល។ ពណ៌ប្រផេះធម្មតា៖ គ្មានព្រំដែនឃុំក្នុងទិន្នន័យ។')}</p>}
    </div>
  );
}
