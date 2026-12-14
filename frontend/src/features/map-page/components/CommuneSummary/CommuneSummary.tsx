'use client';
import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';
import { dayCondition, isCompleteDay } from '@/lib/domain/condition';
import { forecastLevel } from '@/lib/domain/areaLevel';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { IconChevronRight } from '@/components/ui/Icons';
import type { CommuneDetail, ForecastDay } from '@/types/api';

/** The chosen commune's three days in short, with a link to the full picture on Home. */
export function CommuneSummary({ commune, days }: { commune: CommuneDetail; days: ForecastDay[] | undefined }) {
  const { t } = useLanguage();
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
      {commune.approximate && <p className="mt-1 text-[13px] text-fg2">{t.L('This commune has no boundary yet, so its place on the map is approximate.', 'ឃុំ សង្កាត់នេះមិនទាន់មានព្រំដែនទេ ដូច្នេះទីតាំងគ្រាន់តែប្រហាក់ប្រហែល។')}</p>}
      <Link href="/" className="v2-press -mx-2 mt-1 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold text-accent">
        {t.L('Warnings and advice for this commune', 'ការព្រមាន និងដំបូន្មានសម្រាប់ឃុំនេះ')} <IconChevronRight size={18} />
      </Link>
    </div>
  );
}
