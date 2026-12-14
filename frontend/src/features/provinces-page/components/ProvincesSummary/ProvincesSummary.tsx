'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { ageText } from '@/lib/domain/age';
import { countLevels, levelRank } from '@/lib/domain/areaLevel';
import { LEVELS } from '@/lib/domain/levels';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { IconAlert } from '@/components/ui/Icons';
import type { Level } from '@/types/domain';
import type { Row } from '../../lib/rows';

const ORDER: Level[] = ['red', 'orange', 'yellow', 'green'];

/** The answer in two sentences, on the colour of the most serious level. */
export function ProvincesSummary({ rows, onRetry }: { rows: Row[]; onRetry: () => void }) {
  const { t } = useLanguage();
  const { drill, now } = useWeather();
  const c = countLevels(rows.map((r) => r.forecast));
  const warned = c.yellow + c.orange + c.red;
  const worst = ORDER.find((l) => c[l] > 0 && l !== 'green') ?? (c.none ? null : 'green');
  const n = (v: number) => t.digits(v);

  const last = countLevels(rows.map((r) => r.last));
  const lastWarned = last.yellow + last.orange + last.red;
  const newest = rows.map((r) => r.reading?.updated ?? '').sort().at(-1);
  const age = newest && now !== null ? ageText(newest, now, t) : '';

  return (
    <section className="rounded-[22px] p-4 shadow-[var(--c-shadow)] sm:p-6" style={{ background: worst ? `var(--lvb-${worst})` : 'var(--c-card)' }}>
      <div className="flex gap-3.5">
        <span className="mt-1 shrink-0">{worst ? <LevelIcon level={worst} size={38} /> : <IconAlert size={36} />}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-semibold leading-[1.5] lg:text-[24px]">
            {warned > 0
              ? t.L(`${warned} of ${rows.length} provinces have a warning in the next 3 days`, `ខេត្ត ${n(warned)} ក្នុងចំណោម ${n(rows.length)} មានការព្រមានក្នុង ៣ ថ្ងៃខាងមុខ`)
              : c.none
                ? t.L('We can’t check the provinces for warnings', 'មិនអាចពិនិត្យការព្រមានតាមខេត្តបានទេ')
                : t.L('No province passes a warning limit in the next 3 days', 'គ្មានខេត្តណាលើសកម្រិតព្រមានក្នុង ៣ ថ្ងៃខាងមុខទេ')}
          </h2>
          {warned > 0 && worst && (
            <p className="text-[16px] leading-relaxed">
              {t.L('Most serious level: ', 'កម្រិតធ្ងន់ធ្ងរបំផុត៖ ')}
              <strong className="font-semibold" style={{ color: `var(--lvc-${worst})` }}>{t.pick(LEVELS[worst])}</strong>
              {t.L(`, in ${c[worst]} ${c[worst] === 1 ? 'province' : 'provinces'}. Each province shows its most serious commune.`, ` ក្នុងខេត្តចំនួន ${n(c[worst])}។ ខេត្តនីមួយៗបង្ហាញឃុំដែលធ្ងន់ធ្ងរបំផុត។`)}
            </p>
          )}
          {c.none > 0 && (
            <>
              <p className="text-[16px] leading-relaxed">
                {t.L(`Forecast data is missing for ${c.none} ${c.none === 1 ? 'province' : 'provinces'}. This does not mean they are safe.`, `គ្មានទិន្នន័យព្យាករណ៍សម្រាប់ខេត្តចំនួន ${n(c.none)}។ នេះមិនមានន័យថាមានសុវត្ថិភាពទេ។`)}
              </p>
              <button type="button" onClick={onRetry} className="v2-press my-2 min-h-11 rounded-xl bg-accent px-5 text-[15px] font-semibold text-on-accent">{t.L('Try again', 'សាកម្ដងទៀត')}</button>
            </>
          )}
          {ORDER.filter((l) => c[l] > 0).length > 1 && <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {ORDER.filter((l) => c[l] > 0).map((l) => (
              <li key={l} className="flex items-center gap-1.5 text-[15px]">
                <LevelIcon level={l} size={17} />
                {t.pick(LEVELS[l])} <strong className="font-semibold tabular-nums">{n(c[l])}</strong>
              </li>
            ))}
          </ul>}
          <p className="mt-3 border-t border-fg/15 pt-3 text-[15px] leading-relaxed">
            {last.none === rows.length
              ? t.L('The last readings are missing.', 'គ្មានលេខវាស់ចុងក្រោយទេ។')
              : `${t.L(`Last readings, ${age}: `, `លេខវាស់ចុងក្រោយ (${age})៖ `)}${
                  lastWarned
                    ? t.L(`${lastWarned} ${lastWarned === 1 ? 'province was' : 'provinces were'} over a limit.`, `ខេត្ត ${n(lastWarned)} លើសកម្រិតព្រមាន។`)
                    : last.none
                      ? t.L('none over a limit in the data we have.', 'គ្មានខេត្តណាលើសកម្រិត ក្នុងទិន្នន័យដែលមាន។')
                      : t.L('no province was over a limit.', 'គ្មានខេត្តណាលើសកម្រិតព្រមានទេ។')
                }`}
            {last.none > 0 && last.none < rows.length && t.L(` Missing for ${last.none}.`, ` គ្មានទិន្នន័យសម្រាប់ ${n(last.none)}។`)}
          </p>
          <p className="mt-1 text-[13px] text-fg2">
            {drill ? t.L('Drill numbers, not a real warning', 'លេខសមយុទ្ធ មិនមែនការព្រមានពិត') : t.L('Sample forecast, not a real warning', 'ការព្យាករណ៍គំរូ មិនមែនការព្រមានពិត')}
          </p>
        </div>
      </div>
    </section>
  );
}

export const isSerious = (l: Level | null) => levelRank(l) >= 2;
