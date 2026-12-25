'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { useProvinces } from '@/hooks/useWeatherData';
import { ageText, parseReadingTime } from '@/lib/domain/age';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';

/** The age of the saved readings, in large type, because it is the first thing to know about them. */
export function ReadingAge() {
  const { t } = useLanguage();
  const { readings, readingsLoading, now } = useWeather();
  const provinces = useProvinces();
  const all = Object.values(readings.data?.data ?? {});
  const times = all.map((r) => r.updated).filter((u) => parseReadingTime(u) !== null).sort();
  const first = times[0];
  const last = times.at(-1);
  const total = provinces.data?.data.length;

  return (
    <SolidCard title={t.L('Age of the weather data', 'ភាពថ្មីនៃទិន្នន័យអាកាសធាតុ')}>
      {last && now !== null ? (
        <>
          <p className="text-[34px] font-semibold leading-[1.35] lg:text-[40px]">{ageText(last, now, t)}</p>
          <p className="mt-1 text-[16px] leading-relaxed">
            {first === last
              ? t.L(`Updated ${t.dateTime(last)}.`, `ធ្វើបច្ចុប្បន្នភាព ${t.dateTime(last)}។`)
              : t.L(`Data times from ${t.dateTime(first)} to ${last.slice(11, 16)}.`, `ទិន្នន័យពី ${t.dateTime(first)} ដល់ ${t.digits(last.slice(11, 16))}។`)}{' '}
            {t.L('Province weather data from DataEF (source: WeatherAPI.com). We check for new data every 15 minutes.', 'ទិន្នន័យអាកាសធាតុខេត្តពី DataEF (ប្រភព៖ WeatherAPI.com)។ យើងពិនិត្យរកទិន្នន័យថ្មីរៀងរាល់ ១៥ នាទី។')}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-5 border-t border-hair pt-3">
            <div>
              <dt className="text-[13px] text-fg2">{t.L('Provinces with readings', 'ខេត្តដែលមានលេខវាស់')}</dt>
              <dd className="text-[16px] font-semibold">{total ? t.L(`${all.length} of ${total}`, `${t.digits(all.length)} ក្នុងចំណោម ${t.digits(total)}`) : t.digits(all.length)}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-fg2">{t.L('Where each applies', 'តំបន់គ្របដណ្ដប់')}</dt>
              <dd className="text-[16px] font-semibold">{t.L('Whole province', 'ខេត្តទាំងមូល')}</dd>
            </div>
          </dl>
        </>
      ) : readingsLoading || (readings.data && now === null) ? (
        <LoadingLines label={t.L('Loading…', 'កំពុងបើក…')} />
      ) : (
        <MissingNote text={t.L('The readings are missing, so we can’t say how old they are.', 'គ្មានលេខវាស់ទេ ដូច្នេះមិនអាចប្រាប់អាយុបានទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={readings.retry} />
      )}
    </SolidCard>
  );
}
