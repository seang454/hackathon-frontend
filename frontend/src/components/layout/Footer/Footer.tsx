'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useSources } from '@/hooks/useWeatherData';
import { LoadingBlock } from '@/components/ui/States';

/** Data sources and the prototype disclaimer. */
export function Footer() {
  const { t } = useLanguage();
  const sources = useSources();
  return (
    <footer className="mt-10 rounded-[var(--radius-card)] bg-navy-900 p-6 text-sm text-sky-200 sm:p-8">
      <div className="grid gap-8 md:grid-cols-[1.2fr_2fr]">
        <div>
          <p className="text-base font-semibold text-white">{t.L('Weather Forecast Cambodia', 'ព្យាករណ៍អាកាសធាតុកម្ពុជា')}</p>
          <p className="mt-2 leading-relaxed">
            {t.L(
              'A hackathon prototype. Forecasts and warnings use sample data, province readings are a saved DataEF snapshot, and no alert is ever sent.',
              'នេះជាគំរូសម្រាប់ Hackathon។ ការព្យាករណ៍ និងការព្រមានប្រើទិន្នន័យគំរូ លេខវាស់តាមខេត្តជាទិន្នន័យ DataEF ដែលបានរក្សាទុក ហើយមិនមានការព្រមានណាមួយត្រូវបានផ្ញើចេញទេ។',
            )}
          </p>
          <p className="mt-3 text-xs text-sky-200/70">Open Data × AI Venture Hackathon 1.0 · RUPP</p>
        </div>
        <div>
          <p className="mb-2 font-semibold text-white">{t.L('Data sources', 'ប្រភពទិន្នន័យ')}</p>
          {sources.loading && !sources.data ? (
            <LoadingBlock lines={4} />
          ) : sources.error ? (
            <p>{t.L('Source list unavailable.', 'មិនអាចបង្ហាញបញ្ជីប្រភពបានទេ។')}</p>
          ) : (
            <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              {sources.data?.data.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noreferrer" className="underline decoration-sky-200/40 underline-offset-2 hover:text-white">
                    {s.label}
                  </a>
                  {s.licence && <span className="text-sky-200/70"> · {s.licence}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
