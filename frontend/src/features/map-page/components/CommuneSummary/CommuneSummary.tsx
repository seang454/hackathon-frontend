'use client';
import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';
import { useVillagesOf } from '@/hooks/useWeatherData';
import { dayCondition, isCompleteDay } from '@/lib/domain/condition';
import { forecastLevel } from '@/lib/domain/areaLevel';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { IconChevronRight } from '@/components/ui/Icons';
import type { CommuneDetail, ForecastDay } from '@/types/api';

/** The chosen commune's three days in short, with a link to the full picture on Home. */
export function CommuneSummary({ commune, days }: { commune: CommuneDetail; days: ForecastDay[] | undefined }) {
  const { t, lang } = useLanguage();
  const villages = useVillagesOf(commune.code);
  return (
    <div>
      <p className="text-[14px] text-fg2">{t.pick(commune.district)}</p>
      <ul className="mt-1 divide-y divide-hair">
        {[0, 1, 2].map((i) => {
          const d = days?.[i];
          const ok = isCompleteDay(d);
          return (
            <li key={i} className="flex min-h-14 items-center gap-3 py-1.5">
              {ok && <WeatherIcon icon={dayCondition(d).icon} size={30} />}
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block text-[15px] font-medium">{d?.date ? t.dayHeading(i, d.date) : t.L(`Day ${i + 1}`, `ថ្ងៃទី ${t.digits(i + 1)}`)}</span>
                <LevelLabel level={forecastLevel(days, i as 0 | 1 | 2)} />
              </span>
              {ok && <span className="text-[20px] font-medium tabular-nums">{t.num(d.maxTempC)}°</span>}
            </li>
          );
        })}
      </ul>
      {villages.data && villages.data.length > 0 && (
        <div className="mt-3 border-t border-hair pt-3">
          <p className="mb-1.5 text-[12.5px] font-semibold text-fg2">
            {t.L(`Villages in ${commune.en} (${villages.data.length})`, `ភូមិក្នុង${commune.kh} (${t.digits(villages.data.length)})`)}
          </p>
          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {villages.data.map((v) => (
              <span key={v.code} className="rounded-full bg-well px-2.5 py-0.5 text-[12px] font-medium text-fg">
                {lang === 'kh' ? v.nameKh : v.nameEn}
              </span>
            ))}
          </div>
        </div>
      )}
      {commune.approximate && <p className="mt-1 text-[13px] text-fg2">{t.L('This commune has no boundary yet, so its place on the map is approximate.', 'ឃុំ សង្កាត់នេះមិនទាន់មានព្រំដែនទេ ដូច្នេះទីតាំងគ្រាន់តែប្រហាក់ប្រហែល។')}</p>}
      <Link href="/" className="v2-press -mx-2 mt-1 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold text-accent">
        {t.L('Warnings and advice for this commune', 'ការព្រមាន និងដំបូន្មានសម្រាប់ឃុំនេះ')} <IconChevronRight size={18} />
      </Link>
    </div>
  );
}
