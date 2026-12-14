'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useDataCheck } from '@/hooks/useWeatherData';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { IconAlert, IconInfo } from '@/components/ui/Icons';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';

/** Checks the backend runs on the open data. */
export function DataChecks() {
  const { t } = useLanguage();
  const check = useDataCheck();
  return (
    <SolidCard title={t.L('Data checks', 'ការពិនិត្យទិន្នន័យ')}>
      {check.data ? (
        <ul className="divide-y divide-hair">
          {check.data.data.map((item) => (
            <li key={item.title.en} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <span className="mt-0.5 shrink-0">
                {item.kind === 'ok' ? <LevelIcon level="green" size={22} /> : item.kind === 'warn' ? <IconAlert size={22} style={{ color: 'var(--lvc-orange)' }} /> : <IconInfo size={22} className="text-accent" />}
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold leading-normal">
                  <span className="sr-only">{item.kind === 'ok' ? t.L('Passed: ', 'ជាប់៖ ') : item.kind === 'warn' ? t.L('Problem: ', 'បញ្ហា៖ ') : t.L('Note: ', 'ចំណាំ៖ ')}</span>
                  {t.pick(item.title)}
                </h3>
                <p className="mt-0.5 text-[15px] leading-relaxed text-fg2">{t.pick(item.detail)}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : check.error ? (
        <MissingNote text={t.L('The checks did not load, so we can’t say whether the data is good.', 'មិនអាចបើកការពិនិត្យបានទេ ដូច្នេះមិនអាចប្រាប់ថាទិន្នន័យល្អឬទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={check.retry} />
      ) : (
        <LoadingLines lines={4} height={62} label={t.L('Loading…', 'កំពុងបើក…')} />
      )}
    </SolidCard>
  );
}
