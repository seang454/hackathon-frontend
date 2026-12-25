'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { ageText } from '@/lib/domain/age';
import { SolidCard } from '@/components/ui/SolidCard';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { IconChevron, IconChevronRight } from '@/components/ui/Icons';
import { sortRows, type Row, type Sort, type SortKey } from '../../lib/rows';
import { isSerious } from '../ProvincesSummary';

/** Sortable readings. A table on wide screens, stacked rows with the same sorting on phones. */
export function ProvinceList({ rows }: { rows: Row[] }) {
  const { t } = useLanguage();
  const { provinceOf, age } = useListContext();
  const wide = useMediaQuery('(min-width: 900px)');
  const [sort, setSort] = useState<Sort>({ key: 'forecast', desc: true });
  const [query, setQuery] = useState('');
  const sorted = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = rows.filter(({ province }) =>
      [province.en, province.kh, province.code].some(name => String(name).toLowerCase().includes(term)));
    return sortRows(matches, sort, t);
  }, [rows, sort, t, query]);
  const by = (key: SortKey) => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== 'name' }));

  const columns: { key: SortKey; label: string; number?: boolean }[] = [
    { key: 'name', label: t.L('Province', 'ខេត្ត') },
    { key: 'forecast', label: t.L('Next 3 days', '៣ ថ្ងៃខាងមុខ') },
    { key: 'reading', label: t.L('At last reading', 'នៅពេលវាស់ចុងក្រោយ') },
    { key: 'temp', label: t.L('Temp °C', 'សីតុណ្ហភាព °C'), number: true },
    { key: 'rain', label: t.L('Rain mm', 'ភ្លៀង ម.ម'), number: true },
    { key: 'gust', label: t.L('Gusts km/h', 'ខ្យល់កន្ត្រាក់ គ.ម/ម៉ោង'), number: true },
    { key: 'pm25', label: 'PM2.5', number: true },
  ];
  const none = t.L('Missing', 'គ្មាន');
  const val = (v: number | null | undefined, d = 1) => (typeof v === 'number' && Number.isFinite(v) ? t.num(v, d) : none);

  return (
    <SolidCard title={t.L('All provinces', 'ខេត្តទាំងអស់')} note={age}>
      <div className="mb-3 flex items-center gap-3">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)}
          aria-label={t.L('Search provinces', 'ស្វែងរកខេត្ត')}
          placeholder={t.L('Province name or code', 'ឈ្មោះ ឬលេខកូដខេត្ត')}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-hair bg-well px-3 text-base text-fg" />
        <span role="status" className="text-sm text-fg2">{t.num(sorted.length, 0)} / {t.num(rows.length, 0)}</span>
      </div>
      {!sorted.length && query.trim() ? (
        <p className="py-4 text-center text-fg2">{t.L('No matching province.', 'រកមិនឃើញខេត្ត។')}</p>
      ) : wide ? (
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full border-collapse text-[15px]">
            <caption className="sr-only">{t.L('Warning levels and last readings by province. Use the column buttons to sort.', 'កម្រិតព្រមាន និងលេខវាស់ចុងក្រោយតាមខេត្ត។ ចុចលើក្បាលជួរឈរដើម្បីតម្រៀប។')}</caption>
            <thead>
              <tr className="border-b border-hair">
                {columns.map((c) => {
                  const on = sort.key === c.key;
                  return (
                    <th key={c.key} scope="col" aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'} className={`px-2 first:pl-3.5 ${c.number ? 'text-right' : 'text-left'}`}>
                      <button type="button" onClick={() => by(c.key)} className={`inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 text-[14px] ${c.number ? 'flex-row-reverse' : ''} leading-snug ${on ? 'font-semibold text-fg' : 'font-medium text-fg2 hover:text-fg'}`}>
                        {c.label}
                        <IconChevron size={15} className={`shrink-0 ${on ? (sort.desc ? '' : 'rotate-180') : 'invisible'}`} />
                      </button>
                    </th>
                  );
                })}
                <th className="w-10"><span className="sr-only">{t.L('Map', 'ផែនទី')}</span></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ province: p, reading: r, forecast, last }) => (
                <tr key={p.code} className="relative border-b border-hair last:border-0 hover:bg-well" data-serious={isSerious(forecast) || undefined}>
                  <th scope="row" className="h-12 whitespace-nowrap pl-5 pr-2 text-left font-semibold">
                    <Link href={`/map?province=${p.code}`} className="flex min-h-12 items-center after:absolute after:inset-0">
                      {t.pick(p)}
                      {p.code === provinceOf && <span className="ml-2 text-[13px] font-medium text-fg2">{t.L('yours', 'របស់អ្នក')}</span>}
                    </Link>
                  </th>
                  <td className="px-3.5"><Tinted level={forecast} /></td>
                  <td className="px-3.5"><Tinted level={last} /></td>
                  <td className="px-3.5 text-right tabular-nums">{val(r?.tempC)}</td>
                  <td className="px-3.5 text-right tabular-nums">{val(r?.rainMm)}</td>
                  <td className="px-3.5 text-right tabular-nums">{val(r?.gustKmh, 0)}</td>
                  <td className="px-3.5 text-right tabular-nums">{val(r?.pm25)}</td>
                  <td className="pr-4 text-fg2"><IconChevronRight size={17} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="mb-2 flex gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t.L('Sort by', 'តម្រៀបតាម')}</span>
              <select value={sort.key} onChange={(e) => setSort({ key: e.target.value as SortKey, desc: e.target.value !== 'name' })} className="h-12 w-full appearance-none rounded-xl border border-hair bg-surface pl-3 pr-9 text-[16px]">
                {columns.map((c) => <option key={c.key} value={c.key}>{t.L(`Sort: ${c.label}`, `តម្រៀប៖ ${c.label}`)}</option>)}
              </select>
              <IconChevron size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg2" />
            </label>
            <button type="button" onClick={() => setSort((s) => ({ ...s, desc: !s.desc }))} aria-label={t.L('Reverse the order', 'ត្រឡប់លំដាប់')} className="v2-press grid size-12 shrink-0 place-items-center rounded-xl border border-hair">
              <IconChevron size={20} className={sort.desc ? '' : 'rotate-180'} />
            </button>
          </div>
          <ul className="divide-y divide-hair">
            {sorted.map(({ province: p, reading: r, forecast, last }) => (
              <li key={p.code}>
                <Link href={`/map?province=${p.code}`} className="block py-3">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-[16px] font-semibold leading-snug">{t.pick(p)}{p.code === provinceOf && <span className="ml-2 text-[13px] font-medium text-fg2">{t.L('yours', 'របស់អ្នក')}</span>}</span>
                    <span className="flex items-center gap-1.5"><Tinted level={forecast} /><IconChevronRight size={17} className="text-fg2" /></span>
                  </span>
                  <span className="mt-1.5 grid grid-cols-4 gap-2">
                    <Cell label={t.L('Temp', 'កម្ដៅ')} value={val(r?.tempC) + (r ? '°' : '')} />
                    <Cell label={t.L('Rain mm', 'ភ្លៀង ម.ម')} value={val(r?.rainMm)} />
                    <Cell label={t.L('Gusts', 'កន្ត្រាក់')} value={val(r?.gustKmh, 0)} />
                    <Cell label="PM2.5" value={val(r?.pm25)} />
                  </span>
                  {last !== 'green' && <span className="mt-1 flex items-center gap-1.5 text-[13px] text-fg2">{t.L('At last reading:', 'នៅពេលវាស់៖')} <LevelLabel level={last} /></span>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </SolidCard>
  );

  function useListContext() {
    const { reading, now, communeCode } = useWeather();
    return { provinceOf: communeCode.slice(0, 2), age: reading && now !== null ? ageText(reading.updated, now, t) : t.L('age unknown', 'មិនដឹងអាយុ') };
  }
}

/** Warnings sit on their colour so they stand out in a long list; "No warning" stays quiet. */
function Tinted({ level }: { level: Row['forecast'] }) {
  const loud = level && level !== 'green';
  return (
    <span className={loud ? 'inline-flex rounded-lg px-2 py-1' : 'inline-flex px-2 py-1'} style={loud ? { background: `var(--lvb-${level})` } : undefined}>
      <LevelLabel level={level} />
    </span>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block text-[13px] leading-snug text-fg2">{label}</span>
      <span className="block text-[15px] font-medium leading-snug tabular-nums">{value}</span>
    </span>
  );
}
