'use client';
import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';
import { useProvinceMap } from '@/hooks/useWeatherData';
import { IconChevronRight } from '@/components/ui/Icons';
import type { CommuneDetail } from '@/types/api';
import { HomeCard, LoadingLines, MissingNote } from '../HomeCard';

/** Desktop only: where the commune is in Cambodia. The whole picture links to the Map page. */
export function MapPreview({ commune: c }: { commune: CommuneDetail | undefined }) {
  const { t } = useLanguage();
  const map = useProvinceMap();
  const data = map.data?.data;
  return (
    <HomeCard title={t.L('On the map', 'នៅលើផែនទី')}>
      {data ? (
        <Link href="/classic#map" prefetch={false} className="v2-press group relative block overflow-hidden rounded-2xl bg-well" aria-label={t.L('Open the map', 'បើកផែនទី')}>
          <svg viewBox={`-60 -20 ${data.width + 120} ${data.height + 40}`} className="block h-[268px] w-full" aria-hidden="true">
            {data.provinces.map((p) => (
              <path key={p.code} d={p.path} strokeWidth="1.6" vectorEffect="non-scaling-stroke" style={{ fill: p.code === c?.provinceCode ? 'var(--c-map-on)' : 'var(--c-map)', stroke: 'var(--c-well)' }} />
            ))}
            {c && <circle cx={c.x} cy={c.y} r="17" style={{ fill: 'var(--c-accent)', stroke: 'var(--c-card)', strokeWidth: 7 }} />}
          </svg>
          <span className="v2-glass absolute bottom-3 right-3 flex min-h-11 items-center gap-1 rounded-2xl pl-4 pr-2.5 text-[15px] font-semibold text-fg">
            {t.L('Open the map', 'បើកផែនទី')} <IconChevronRight size={18} />
          </span>
        </Link>
      ) : map.error ? (
        <MissingNote text={t.L('The map did not load.', 'មិនអាចបើកផែនទីបានទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={map.retry} />
      ) : (
        <LoadingLines lines={4} label={t.L('Loading the map…', 'កំពុងបើកផែនទី…')} />
      )}
    </HomeCard>
  );
}
