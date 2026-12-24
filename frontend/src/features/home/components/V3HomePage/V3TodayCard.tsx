'use client';
import type { ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { ageText } from '@/lib/domain/age';
import { IconDrop, IconUmbrella, IconWind } from '@/components/ui/Icons';
import { AnimatedNumber } from '@/components/motion';
import { LoadingLines, MissingNote } from '@/components/ui/SolidCard';
import type { WeatherState } from '@/providers/WeatherProvider';
import { V3WeatherArt } from './V3WeatherArt';

function translateLiveCondition(raw: string, L: (en: string, kh: string) => string): string {
  const s = raw.trim().toLowerCase();
  if (s === 'clear') return L('Clear sky', 'មេឃស្រឡះ');
  if (s === 'sunny') return L('Sunny', 'មានពន្លឺថ្ងៃ');
  if (s.includes('partly cloudy')) return L('Partly cloudy', 'មានពពកខ្លះ');
  if (s.includes('overcast') || s.includes('cloudy')) return L('Cloudy', 'មានពពកច្រើន');
  if (s.includes('thunder') || s.includes('storm')) return L('Thunderstorm', 'មានផ្គររន្ទះ');
  if (s.includes('heavy rain')) return L('Heavy rain', 'ភ្លៀងធ្លាក់ខ្លាំង');
  if (s.includes('rain') || s.includes('drizzle') || s.includes('shower')) return L('Rain showers', 'មានភ្លៀងធ្លាក់');
  if (s.includes('mist') || s.includes('fog')) return L('Misty', 'មានអ័ព្ទ');
  return raw;
}

/** Hero Today card from V3 Home, using the webpage's surface/well/accent tokens for light & dark mode. */
export function V3TodayCard({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { today, condition, reading: observation, drill, forecastLoading, forecast, now } = home;

  const reading = drill ? undefined : observation;
  const hasLiveTemp = !drill && typeof reading?.tempC === 'number' && Number.isFinite(reading.tempC);
  const displayTemp = hasLiveTemp ? reading.tempC : today?.maxTempC;
  const observed = hasLiveTemp ? reading?.condition?.trim() : undefined;
  const liveConditionText = observed ? translateLiveCondition(observed, t.L) : condition ? t.pick(condition.label) : '';
  const observedIcon = !observed ? undefined
    : /thunder|storm/i.test(observed) ? 'storm'
    : /heavy rain/i.test(observed) ? 'rain'
    : /rain|drizzle|shower/i.test(observed) ? 'showers'
    : /cloud|overcast|fog|mist/i.test(observed) ? 'cloud'
    : /sunny|clear/i.test(observed) ? 'sun' : undefined;

  const badgeText = drill ? t.L('Drill numbers', 'លេខសមយុទ្ធ')
    : hasLiveTemp ? t.L('Province reading', 'ទិន្នន័យខេត្ត')
    : today ? t.L('Forecast high', 'សីតុណ្ហភាពខ្ពស់ព្យាករណ៍') : t.L('Forecast', 'ការព្យាករណ៍');
  const windVal =
    typeof reading?.windKmh === 'number' && Number.isFinite(reading.windKmh)
      ? `${t.num(reading.windKmh)} ${t.unit.kmh}`
      : typeof today?.maxGustKmh === 'number'
        ? `${t.num(today.maxGustKmh)} ${t.unit.kmh}`
        : '–';

  const humidityVal =
    typeof reading?.humidity === 'number' && Number.isFinite(reading.humidity)
      ? `${t.num(reading.humidity)}%`
      : '–';

  const rainChanceVal =
    typeof today?.rainChance === 'number' && Number.isFinite(today.rainChance)
      ? `${t.num(today.rainChance)}%`
      : '–';

  const subParts: string[] = [];
  if (typeof reading?.feelsLikeC === 'number' && Number.isFinite(reading.feelsLikeC)) {
    subParts.push(t.L(`Feels like ${t.num(reading.feelsLikeC)}°`, `អារម្មណ៍ដូច ${t.num(reading.feelsLikeC)}°`));
  }
  if (typeof today?.maxTempC === 'number' && Number.isFinite(today.maxTempC)) {
    subParts.push(t.L(`High ${t.num(today.maxTempC)}°`, `ក្ដៅបំផុត ${t.num(today.maxTempC)}°`));
  }
  if (typeof today?.minTempC === 'number' && Number.isFinite(today.minTempC)) {
    subParts.push(t.L(`Low ${t.num(today.minTempC)}°`, `ទាបបំផុត ${t.num(today.minTempC)}°`));
  }
  const feelsLike = subParts.length ? subParts.join(' · ') : t.L("Today's weather", 'អាកាសធាតុថ្ងៃនេះ');

  return (
    <section
      aria-label={t.L("Today's weather", 'អាកាសធាតុថ្ងៃនេះ')}
      className="glass-card rounded-3xl p-5 text-fg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[17px] font-medium leading-snug">{t.L('Today', 'ថ្ងៃនេះ')}</h2>
          {today?.date && <span className="text-[14px] text-fg2">{t.dayMonth(today.date)}</span>}
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-well px-2.5 py-1 text-[12px] font-medium text-fg2">
          {hasLiveTemp && <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />}
          {badgeText}
        </span>
      </div>

      {condition && today ? (
        <>
          <div className="mt-2 flex items-center justify-between gap-1">
            <p className="text-[clamp(3rem,17vw,4.5rem)] font-light leading-none tabular-nums sm:text-[84px]">
              <AnimatedNumber value={typeof displayTemp === 'number' ? `${t.num(displayTemp)}°` : '–'} />
            </p>
            <V3WeatherArt icon={observedIcon ?? condition.icon} />
          </div>

          <div className="mt-1">
            <p className="text-[18px] font-semibold leading-snug">{liveConditionText}</p>
            <p className="mt-0.5 text-[15px] text-fg2">
              {feelsLike}
              {hasLiveTemp && reading?.updated && now !== null ? ` · ${ageText(reading.updated, now, t)}` : ''}
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2">
            <StatTile icon={<IconWind size={16} />} label={reading?.windKmh == null ? t.L('Peak gust', 'ខ្យល់កន្ត្រាក់') : t.L('Wind', 'ខ្យល់')} value={windVal} />
            <StatTile icon={<IconDrop size={16} />} label={t.L('Humidity', 'សំណើម')} value={humidityVal} />
            <StatTile icon={<IconUmbrella size={16} />} label={t.L('Rain chance', 'ឱកាសភ្លៀង')} value={rainChanceVal} />
          </dl>
        </>
      ) : forecastLoading ? (
        <div className="mt-4">
          <LoadingLines lines={3} height={54} label={t.L("Loading today's forecast…", 'កំពុងបើកការព្យាករណ៍ថ្ងៃនេះ…')} />
        </div>
      ) : (
        <div className="mt-4">
          <MissingNote
            text={t.L("Today's forecast is missing. The data service did not answer.", 'គ្មានទិន្នន័យព្យាករណ៍សម្រាប់ថ្ងៃនេះទេ។ សេវាទិន្នន័យមិនឆ្លើយតប។')}
            action={t.L('Try again', 'សាកម្ដងទៀត')}
            onRetry={forecast.retry}
          />
        </div>
      )}
    </section>
  );
}

function StatTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-[20px] bg-well px-2.5 py-3 sm:px-4">
      <dt className="flex flex-col gap-1.5 text-[13px] leading-relaxed text-fg2"><span className="text-accent">{icon}</span>{label}</dt>
      <dd className="break-words leading-relaxed text-[15px] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
