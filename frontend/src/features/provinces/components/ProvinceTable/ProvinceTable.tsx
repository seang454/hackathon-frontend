'use client';
import { useMemo, useState } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useProvinces } from '@/hooks/useWeatherData';
import { LEVELS } from '@/lib/domain/levels';
import { levelOf, nowAlerts } from '@/lib/domain/rules';
import { repository } from '@/lib/api/repository';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingBlock, SourceTag } from '@/components/ui/States';
import { WarningBadge } from '@/components/ui/WarningBadge';
import { IconTable } from '@/components/ui/Icons';
import type { Reading } from '@/types/api';
import type { Resource } from '@/hooks/useResource';

type SortKey = 'name' | 'level' | 'temp' | 'rain' | 'gust' | 'pm25';

/** All 25 provinces with their snapshot readings. Sortable; click a row to open that province. */
export function ProvinceTable({
  readings, selected, onPick,
}: { readings: Resource<{ data: Record<string, Reading> }>; selected: string; onPick: (code: string) => void }) {
  const { t } = useLanguage();
  const provinces = useProvinces();
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'level', desc: true });

  const rows = useMemo(() => {
    const list = (provinces.data?.data ?? []).map((p) => {
      const r = readings.data?.data[p.code];
      return { p, r, level: levelOf(nowAlerts(r)) };
    });
    const val = (x: (typeof list)[number]): number | string => {
      switch (sort.key) {
        case 'name': return t.pick(x.p);
        case 'level': return LEVELS[x.level].rank * 1000 + (x.r?.heatIndexC ?? 0);
        case 'temp': return x.r?.tempC ?? -1;
        case 'rain': return x.r?.rainMm ?? -1;
        case 'gust': return x.r?.gustKmh ?? -1;
        case 'pm25': return x.r?.pm25 ?? -1;
      }
    };
    return list.sort((a, b) => {
      const A = val(a), B = val(b);
      const c = typeof A === 'string' ? A.localeCompare(String(B)) : A - (B as number);
      return sort.desc ? -c : c;
    });
  }, [provinces.data, readings.data, sort, t]);

  const open = async (code: string) => {
    const res = await repository.communes({ province: code });
    if (res.data[0]) onPick(res.data[0].code);
    document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' });
  };

  const Th = ({ k, children, num = false }: { k: SortKey; children: React.ReactNode; num?: boolean }) => (
    <th scope="col" aria-sort={sort.key === k ? (sort.desc ? 'descending' : 'ascending') : 'none'} className={`px-3 py-2.5 font-semibold ${num ? 'text-right' : 'text-left'}`}>
      <button type="button" onClick={() => setSort((s) => ({ key: k, desc: s.key === k ? !s.desc : k !== 'name' }))} className="inline-flex items-center gap-1 hover:text-navy-900">
        {children}
        <span aria-hidden="true" className={sort.key === k ? 'text-blue-600' : 'text-line'}>{sort.key === k && !sort.desc ? '▲' : '▼'}</span>
      </button>
    </th>
  );

  const error = provinces.error ?? readings.error;
  return (
    <Card id="provinces" icon={<IconTable size={19} />} title={t.L('Province readings', 'លេខវាស់តាមខេត្ត')} subtitle={t.L('All 25 provinces · tap a row to open it', 'ខេត្តទាំង ២៥ · ចុចលើជួរដើម្បីបើក')} action={<SourceTag kind="snapshot" />}>
      {error && !provinces.data ? (
        <ErrorState error={error} onRetry={() => { provinces.retry(); readings.retry(); }} />
      ) : !provinces.data ? (
        <LoadingBlock lines={6} />
      ) : (
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-y border-line bg-paper text-xs text-muted">
              <tr>
                <Th k="name">{t.L('Province', 'ខេត្ត')}</Th>
                <Th k="level">{t.L('Level now', 'កម្រិតពេលនេះ')}</Th>
                <Th k="temp" num>{t.L('Temp °C', 'សីតុណ្ហភាព')}</Th>
                <Th k="rain" num>{t.L('Rain mm', 'ភ្លៀង ម.ម')}</Th>
                <Th k="gust" num>{t.L('Gust', 'ខ្យល់')}</Th>
                <Th k="pm25" num>PM2.5</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, r, level }) => (
                <tr
                  key={p.code}
                  onClick={() => open(p.code)}
                  className={`cursor-pointer border-b border-line/70 transition-colors hover:bg-sky-50 ${p.code === selected ? 'bg-sky-50/70' : ''}`}
                >
                  <th scope="row" className="px-3 py-2 text-left font-medium">
                    <button type="button" onClick={(e) => { e.stopPropagation(); open(p.code); }} className="text-left hover:text-blue-600">
                      {t.pick(p)}
                    </button>
                  </th>
                  <td className="px-3 py-2">{r ? <WarningBadge level={level} size="sm" /> : t.L('No data', 'គ្មានទិន្នន័យ')}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.num(r?.tempC, 1)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.num(r?.rainMm, 1)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.num(r?.gustKmh, 1)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.num(r?.pm25, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
