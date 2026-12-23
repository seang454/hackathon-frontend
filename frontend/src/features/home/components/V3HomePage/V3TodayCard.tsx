'use client';
import type { ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { ageText } from '@/lib/domain/age';
import { IconDrop, IconUmbrella, IconWind } from '@/components/ui/Icons';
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
  const { today, condition, reading, drill, forecastLoading, forecast, now } = home;

  const hasLiveTemp = !drill && typeof reading?.tempC === 'number' && Number.isFinite(reading.tempC);
  const displayTemp = hasLiveTemp ? reading.tempC : today?.maxTempC;
  const liveConditionText =
    !drill && reading?.condition?.trim()
      ? translateLiveCondition(reading.condition, t.L)
      : condition
        ? t.pick(condition.label)
        : '';

  const badgeText = drill ? t.L('Drill numbers', 'លេខសមយុទ្ធ') : t.L('Live', 'ផ្ទាល់');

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
  const feelsLike = subParts.length ? subParts.join(' · ') : t.L("Today's weather", 'អាកាសធាតុថ្ងៃនេះ');

  return (
    <section
      aria-label={t.L("Today's weather", 'អាកាសធាតុថ្ងៃនេះ')}
      className="glass-card rounded-[28px] p-5 text-fg"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[18px] font-semibold leading-normal">{t.L('Today', 'ថ្ងៃនេះ')}</h2>
          {today?.date && <span className="text-[15px] text-fg2">{t.dayMonth(today.date)}</span>}
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-well px-2.5 py-1 text-[13px] font-medium text-fg2">
          {!drill && <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" />}
          {badgeText}
        </span>
      </div>

      {condition && today ? (
        <>
          <div className="mt-2 flex items-center justify-between gap-4">
            <p className="text-[72px] font-light leading-none tracking-[-0.03em] tabular-nums sm:text-[84px]">
              {typeof displayTemp === 'number' ? `${t.num(displayTemp)}°` : '–'}
            </p>
            <V3WeatherArt icon={condition.icon} />
          </div>

          <div className="mt-1">
            <p className="text-[18px] font-semibold leading-snug">{liveConditionText}</p>
            <p className="mt-0.5 text-[15px] text-fg2">
              {feelsLike}
              {!drill && reading?.updated && now !== null ? ` · ${ageText(reading.updated, now, t)}` : ''}
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2">
            <StatTile icon={<IconWind size={20} />} label={t.L('Wind', 'ខ្យល់')} value={windVal} />
            <StatTile icon={<IconDrop size={20} />} label={t.L('Humidity', 'សំណើម')} value={humidityVal} />
            <StatTile icon={<IconUmbrella size={20} />} label={t.L('Rain chance', 'ឱកាសភ្លៀង')} value={rainChanceVal} />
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
    <div className="flex flex-col gap-1.5 rounded-[20px] bg-well px-3 py-3.5">
      <span className="text-accent">{icon}</span>
      <dt className="truncate text-[13px] text-fg2">{label}</dt>
      <dd className="truncate text-[15px] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
