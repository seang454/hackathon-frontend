import Link from 'next/link';
import type { CSSProperties } from 'react';
import { IconChevronRight } from '@/components/ui/Icons';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SourceCitations } from '@/features/ai-chat/SourceCitations';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Name } from '@/types/api';
import styles from './HarvestPreview.module.css';

export interface CropProfile {
  code: string;
  nameEn: string;
  nameKh: string;
  minTempC: number;
  maxTempC: number;
  maxSprayWindKph: number;
  dailyWaterNeedMm: number;
  minSoilMoisture: number;
  descriptionEn: string;
  descriptionKh: string;
}

export interface SprayWindow {
  startTime: string;
  endTime: string;
  avgWindKph: number;
  maxRainProbPct: number;
  avgTempC: number;
  rating: string;
}

export interface DryingWindow {
  date: string;
  sunrise: string;
  sunset: string;
  daylightHours: number;
  maxRainProbPct: number;
  totalRainMm: number;
  avgDaytimeHumidityPct: number;
  rating: string;
  adviceEn: string;
  adviceKh: string;
}

export interface CropAdvisory {
  locationCode: string;
  locationNameEn: string;
  locationNameKh: string;
  crop: CropProfile;
  forecastFetchedAt: string;
  irrigation: {
    action: string;
    todayEt0Mm: number | null;
    next24hRainMm: number | null;
    rootSoilMoisture: number | null;
    adviceEn: string;
    adviceKh: string;
  } | null;
  bestSprayWindows?: SprayWindow[];
  dryingWindows?: DryingWindow[];
  cropStressLevel: string | null;
  currentVpdKpa: number | null;
  fieldRisksEn: string[];
  fieldRisksKh: string[];
}

export interface LiveHarvestReport {
  province: Name;
  crop: CropProfile;
  plantingDate: string;
  water: 'rain' | 'irrigation';
  area: number;
  advisory: CropAdvisory | null;
  aiText: string;
  sources: string[];
  streaming: boolean;
}

const riceStalks = Array.from({ length: 45 }, (_, index) => {
  const progress = index / 44;
  return {
    left: `${5 + progress * 90}%`,
    height: `${8 + Math.min(1, progress / 0.81) * 54 + (index % 5) * 2}%`,
    '--lean': `${((index % 7) - 3) * 2}deg`,
    color: progress > 0.8 ? '#bd8728' : progress < 0.25 ? '#85aa98' : '#3f8269',
  } as CSSProperties;
});

const DAY_MS = 86_400_000;

export function HarvestPreview({
  report,
  error,
  fieldName,
  className,
}: {
  report: LiveHarvestReport | null;
  error: string | null;
  fieldName: string;
  className: string;
}) {
  const { t, lang } = useLanguage();
  const day = new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH-u-nu-khmr' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const planting = report ? Date.parse(`${report.plantingDate}T00:00:00Z`) : null;
  const milestones = [
    { title: t.L('Plant', 'ដាំដុះ'), days: 0 },
    { title: t.L('Flowering', 'ចេញផ្កា'), days: 85 },
    { title: t.L('Harvest', 'ប្រមូលផល'), days: 115 },
  ];

  const adv = report?.advisory;
  const risks = adv ? (lang === 'kh' ? adv.fieldRisksKh : adv.fieldRisksEn) : [];

  return (
    <section aria-labelledby="harvest-title" className={className}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="harvest-title" className="text-lg font-semibold">
          {t.L('Live field & harvest analysis', 'ការវិភាគដីដាំដុះ និងទិន្នផលផ្ទាល់')}
        </h2>
        <p className="text-xs text-fg2">
          {t.L('Live Open-Meteo + AI RAG', 'ទិន្នន័យផ្ទាល់ Open-Meteo + AI')}
        </p>
      </header>

      <div aria-live="polite" className="mt-4">
        {report ? (
          <>
            <p className="text-sm font-medium text-fg2">{fieldName}</p>

            {adv && (
              <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Metric
                  label={t.L('Crop stress', 'ភាពតានតឹងដំណាំ')}
                  value={adv.cropStressLevel ?? '–'}
                />
                <Metric
                  label={t.L('Today ET₀', 'ការហួតទឹក ET₀')}
                  value={
                    typeof adv.irrigation?.todayEt0Mm === 'number'
                      ? `${t.num(adv.irrigation.todayEt0Mm, 1)} ${t.unit.mm}`
                      : '–'
                  }
                />
                <Metric
                  label={t.L('24h rain', 'ភ្លៀង ២៤ ម៉ោង')}
                  value={
                    typeof adv.irrigation?.next24hRainMm === 'number'
                      ? `${t.num(adv.irrigation.next24hRainMm, 1)} ${t.unit.mm}`
                      : '–'
                  }
                />
                <Metric
                  label={t.L('Soil moisture', 'សំណើមដីឫស')}
                  value={
                    typeof adv.irrigation?.rootSoilMoisture === 'number'
                      ? `${t.num(adv.irrigation.rootSoilMoisture, 2)} m³/m³`
                      : '–'
                  }
                />
              </dl>
            )}

            {adv?.irrigation && (
              <div className="mt-3 rounded-xl bg-well p-3.5 text-sm leading-relaxed">
                <p className="font-semibold text-accent">
                  {t.L('Irrigation guidance', 'ការណែនាំស្រោចស្រព')} ({adv.irrigation.action})
                </p>
                <p className="mt-1">{lang === 'kh' ? adv.irrigation.adviceKh : adv.irrigation.adviceEn}</p>
              </div>
            )}

            <div className="mt-3 rounded-xl bg-well p-4 text-[15px] leading-relaxed">
              <p className="text-xs font-semibold uppercase tracking-wide text-fg2">
                {t.L('AI Yield & Agronomy Estimate', 'ការប៉ាន់ស្មានទិន្នផលដោយ AI')}
              </p>
              {report.aiText ? (
                <MarkdownText content={report.aiText} className="mt-2" />
              ) : report.streaming ? (
                <p className="mt-2 text-fg2">{t.L('Generating live estimate…', 'កំពុងបង្កើតការប៉ាន់ស្មានផ្ទាល់…')}</p>
              ) : null}
              {error && (
                <p role="alert" className="mt-2 text-sm font-medium text-[var(--lvc-red)]">
                  {t.L('Could not reach the AI advisor right now.', 'មិនអាចភ្ជាប់ទៅ AI បានទេនៅពេលនេះ។')}
                </p>
              )}
              {report.sources.length > 0 && <SourceCitations sources={report.sources} compact />}
            </div>
          </>
        ) : (
          <p className="rounded-xl bg-well px-4 py-3 text-sm leading-relaxed text-fg2">
            {t.L(
              'Fill in your field details and select Estimate yield to get live soil/weather telemetry and an AI-grounded harvest estimate.',
              'បំពេញព័ត៌មានដីដាំដុះ រួចជ្រើស ប៉ាន់ស្មានទិន្នផល ដើម្បីមើលទិន្នន័យអាកាសធាតុផ្ទាល់ និងការប៉ាន់ស្មានទិន្នផលដោយ AI។',
            )}
          </p>
        )}
      </div>

      <figure className="mt-5">
        <div className={styles.field} data-empty={report ? undefined : ''} aria-hidden="true">
          <div className={styles.water} />
          {riceStalks.map((style, index) => (
            <span key={index} className={styles.stalk} style={style} />
          ))}
        </div>
        <figcaption>
          <ol className="mt-3 flex justify-between gap-2 text-xs sm:text-sm">
            {milestones.map(({ title, days }) => (
              <li key={title} className="last:text-right">
                <span className="block text-fg2">{title}</span>
                {planting !== null && <span className="mt-0.5 block font-medium">{day.format(planting + days * DAY_MS)}</span>}
              </li>
            ))}
          </ol>
        </figcaption>
      </figure>

      {risks.length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold">{t.L('Live field risks', 'ហានិភ័យដីដាំដុះផ្ទាល់')}</h3>
          <ul className="mt-2 divide-y divide-hair border-y border-hair text-sm">
            {risks.map((risk) => (
              <li key={risk} className="py-2.5 leading-relaxed text-fg">
                {risk}
              </li>
            ))}
          </ul>
        </div>
      )}

      {adv?.bestSprayWindows && adv.bestSprayWindows.length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold">
            {t.L('Best 3-hour spraying windows (48h)', 'ម៉ោងល្អបំផុតសម្រាប់បាញ់ថ្នាំ/ជី (៤៨ ម៉ោង)')}
          </h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {adv.bestSprayWindows.slice(0, 4).map((w) => (
              <div key={`${w.startTime}-${w.endTime}`} className="rounded-xl border border-hair bg-well p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-fg">
                    {w.startTime.slice(5, 16).replace('T', ' ')} → {w.endTime.slice(11, 16)}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      background: w.rating === 'IDEAL' || w.rating === 'GOOD' ? 'var(--lvb-green)' : 'var(--lvb-yellow)',
                      color: w.rating === 'IDEAL' || w.rating === 'GOOD' ? 'var(--lvc-green)' : 'var(--lvc-yellow)',
                    }}
                  >
                    {w.rating}
                  </span>
                </div>
                <p className="mt-1.5 text-fg2">
                  {t.L(
                    `Wind ${t.num(w.avgWindKph, 1)} km/h · Rain ${t.num(w.maxRainProbPct, 0)}% · ${t.num(w.avgTempC, 1)}°C`,
                    `ខ្យល់ ${t.num(w.avgWindKph, 1)} គ.ម/ម៉ · ភ្លៀង ${t.num(w.maxRainProbPct, 0)}% · ${t.num(w.avgTempC, 1)}°C`,
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {adv?.dryingWindows && adv.dryingWindows.length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold">
            {t.L('5-day sun-drying windows', 'ថ្ងៃល្អសម្រាប់ហាលកសិផល (៥ ថ្ងៃ)')}
          </h3>
          <div className="mt-2 space-y-2">
            {adv.dryingWindows.slice(0, 5).map((d) => {
              const good = d.rating === 'IDEAL' || d.rating === 'GOOD';
              const poor = d.rating === 'POOR' || d.rating === 'AVOID';
              return (
                <div key={d.date} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hair bg-well px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-fg">{t.dayMonth(d.date)}</span>
                      <span className="text-fg2">
                        {t.num(d.daylightHours, 1)}h · {t.L('Rain', 'ភ្លៀង')} {t.num(d.maxRainProbPct, 0)}% · {t.L('Humidity', 'សំណើម')} {t.num(d.avgDaytimeHumidityPct, 0)}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-fg2">{lang === 'kh' ? d.adviceKh : d.adviceEn}</p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      background: good ? 'var(--lvb-green)' : poor ? 'var(--lvb-red)' : 'var(--lvb-yellow)',
                      color: good ? 'var(--lvc-green)' : poor ? 'var(--lvc-red)' : 'var(--lvc-yellow)',
                    }}
                  >
                    {d.rating}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="max-w-md text-xs leading-relaxed text-fg2">
          {t.L(
            'Powered by live Open-Meteo soil/weather data and Cambodia agricultural research reports.',
            'ដំណើរការដោយទិន្នន័យដី និងអាកាសធាតុ Open-Meteo ផ្ទាល់ និងឯកសារស្រាវជ្រាវកសិកម្មកម្ពុជា។',
          )}
        </p>
        <Link href="/advice" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
          {t.L('Ask the AI advisor', 'សួរជំនួយការ AI')}
          <IconChevronRight size={16} aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-well px-3 py-2.5">
      <dt className="truncate text-xs text-fg2">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
