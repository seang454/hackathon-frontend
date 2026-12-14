'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useSources } from '@/hooks/useWeatherData';
import { IconOpen } from '@/components/ui/Icons';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';

/** Every dataset, with a link to its own page. */
export function SourceList() {
  const { t } = useLanguage();
  const sources = useSources();
  return (
    <SolidCard title={t.L('Sources', 'ប្រភព')}>
      {sources.data ? (
        <>
          <ul className="divide-y divide-hair">
            {sources.data.data.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="-mx-2 flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 text-[15px] font-medium leading-normal hover:bg-well">
                  <span className="min-w-0 flex-1">
                    {s.label.replace(' · ', ': ')}
                    {s.licence && <span className="block text-[13px] font-normal text-fg2">{s.licence}</span>}
                  </span>
                  <span className="sr-only">{t.L('(opens in a new tab)', '(បើកក្នុងផ្ទាំងថ្មី)')}</span>
                  <IconOpen size={18} className="shrink-0 text-fg2" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] leading-relaxed text-fg2">{t.L('Open-Meteo is planned for the real forecast. It is not connected yet.', 'Open-Meteo គ្រោងប្រើសម្រាប់ការព្យាករណ៍ពិត។ មិនទាន់ភ្ជាប់នៅឡើយទេ។')}</p>
        </>
      ) : sources.error ? (
        <MissingNote text={t.L('The source list did not load.', 'មិនអាចបើកបញ្ជីប្រភពបានទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={sources.retry} />
      ) : (
        <LoadingLines lines={5} label={t.L('Loading…', 'កំពុងបើក…')} />
      )}
    </SolidCard>
  );
}
