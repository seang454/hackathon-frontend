import Link from 'next/link';
import { IconChevronRight, IconSparkles } from '@/components/ui/Icons';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SourceCitations } from '@/features/ai-chat/SourceCitations';
import { useLanguage } from '@/providers/LanguageProvider';
import type { FieldFacts } from '@/lib/domain/fieldFacts';
import type { Name } from '@/types/api';
import { CropGrowthTimeline } from './CropGrowthTimeline';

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
  maxGustKph?: number;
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
  noticeEn?: string;
  noticeKh?: string;
}

export interface LiveHarvestReport {
  province: Name & { code: string };
  /** Only the name. Crop limits come from the advisory, so a crop without a profile never gets invented ones. */
  crop: Pick<CropProfile, 'code' | 'nameEn' | 'nameKh'>;
  plantingDate: string;
  water: 'rain' | 'irrigation';
  area: number;
  advisory: CropAdvisory | null;
  /** Weather only, for a crop without a profile. */
  facts: FieldFacts | null;
  aiText: string;
  sources: string[];
  streaming: boolean;
}

/**
 * Usual days from planting to flowering and harvest, for annual crops only. General guidance, not a forecast:
 * a crop that is not listed gets no timeline.
 */
const CYCLE_DAYS: Record<string, { flower: number; harvest: number }> = {
  RICE_WET: { flower: 85, harvest: 120 },
  RICE_DRY: { flower: 75, harvest: 105 },
  CASSAVA: { flower: 150, harvest: 270 },
  CORN: { flower: 60, harvest: 95 },
  VEGETABLES: { flower: 30, harvest: 55 },
};

export function HarvestPreview({
  report,
  error,
  aiLoading,
  quotaReached,
  onAskAi,
  fieldName,
  className,
}: {
  report: LiveHarvestReport | null;
  error: string | null;
  aiLoading: boolean;
  quotaReached: boolean;
  onAskAi: () => void;
  fieldName: string;
  className: string;
}) {
  const { t, lang } = useLanguage();
  const adv = report?.advisory;
  const cycle = report ? CYCLE_DAYS[report.crop.code.toUpperCase()] : undefined;
  const facts: FieldFacts | null = adv
    ? {
        et0Mm: adv.irrigation?.todayEt0Mm ?? null,
        rain24hMm: adv.irrigation?.next24hRainMm ?? null,
        soilMoisture: adv.irrigation?.rootSoilMoisture ?? null,
      }
    : (report?.facts ?? null);
  const risks = adv ? (lang === 'kh' ? adv.fieldRisksKh : adv.fieldRisksEn) : [];

  return (
    <section aria-labelledby="harvest-title" className={className}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="harvest-title" className="text-lg font-semibold">
          {t.L('Weather at your field', 'អាកាសធាតុនៅដីរបស់អ្នក')}
        </h2>
        <p className="text-xs text-fg2">
          {t.L('Open-Meteo model estimate', 'ការប៉ាន់ស្មានតាមម៉ូដែល Open-Meteo')}
        </p>
      </header>

      <div aria-live="polite" className="mt-4">
        {report ? (
          <>
            <p className="text-sm font-medium text-fg2">{fieldName}</p>

            <div className="mt-3 rounded-2xl border border-hair bg-well p-4 text-sm leading-relaxed">
              {report.crop.code === 'CUSTOM' ? (
                <p>
                  {t.L(
                    `We have no crop profile for ${report.crop.nameEn}. Only the weather at this place is shown, with no crop advice.`,
                    `យើងមិនមានព័ត៌មានដំណាំសម្រាប់ «${report.crop.nameKh}» ទេ។ ខាងក្រោមបង្ហាញតែអាកាសធាតុនៅទីនេះ មិនមែនជាដំបូន្មានដំណាំទេ។`,
                  )}
                </p>
              ) : (
                adv && (
                  <p>
                    {t.L(
                      `Crop range ${t.num(adv.crop.minTempC)}–${t.num(adv.crop.maxTempC)}°C · Water need ${t.num(adv.crop.dailyWaterNeedMm, 1)} mm/day`,
                      `សីតុណ្ហភាពសម្រាប់ដំណាំ ${t.num(adv.crop.minTempC)}–${t.num(adv.crop.maxTempC)}°C · ត្រូវការទឹក ${t.num(adv.crop.dailyWaterNeedMm, 1)} ម.ម/ថ្ងៃ`,
                    )}
                    {typeof adv.currentVpdKpa === 'number' &&
                      t.L(` · Air dryness (VPD) ${t.num(adv.currentVpdKpa, 2)} kPa`, ` · ភាពស្ងួតខ្យល់ (VPD) ${t.num(adv.currentVpdKpa, 2)} kPa`)}
                  </p>
                )
              )}
              <p className="text-fg2">
                {t.L(
                  'We do not estimate your harvest or say if a place suits a crop. Ask your local agriculture office.',
                  'យើងមិនប៉ាន់ស្មានទិន្នផល ឬប្រាប់ថាទីតាំងសមនឹងដំណាំឬទេ។ សូមសួរការិយាល័យកសិកម្មមូលដ្ឋាន។',
                )}
              </p>
            </div>

            {facts && (
              <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {adv && (
                  <Metric
                    label={t.L('Crop stress', 'ភាពតានតឹងដំណាំ')}
                    value={adv.cropStressLevel ?? '–'}
                  />
                )}
                <Metric
                  label={t.L('Water loss (ET₀)', 'ទឹកហួតថ្ងៃនេះ (ET₀)')}
                  value={
                    facts.et0Mm !== null
                      ? `${t.num(facts.et0Mm, 1)} ${t.unit.mm}`
                      : '–'
                  }
                />
                <Metric
                  label={t.L('24h rain', 'ភ្លៀង ២៤ ម៉ោង')}
                  value={
                    facts.rain24hMm !== null
                      ? `${t.num(facts.rain24hMm, 1)} ${t.unit.mm}`
                      : '–'
                  }
                />
                <Metric
                  label={t.L('Soil moisture', 'សំណើមដីឫស')}
                  value={
                    facts.soilMoisture !== null
                      ? `${t.num(facts.soilMoisture, 2)} m³/m³`
                      : '–'
                  }
                />
              </dl>
            )}

            {adv?.irrigation && (
              <div className="mt-3 rounded-2xl bg-well p-3.5 text-sm leading-relaxed">
                <p className="font-medium text-accent">
                  {t.L('Watering estimate (experimental)', 'ការប៉ាន់ស្មានទឹក (ពិសោធន៍)')}
                </p>
                <p className="mt-1">{lang === 'kh' ? adv.irrigation.adviceKh : adv.irrigation.adviceEn}</p>
                {adv.noticeEn && <p className="mt-2 text-[13px] text-fg2">{lang === 'kh' ? adv.noticeKh : adv.noticeEn}</p>}
              </div>
            )}

            <div className="mt-3 rounded-2xl border border-hair bg-well p-4 text-[15px] leading-relaxed">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-fg2">
                  <IconSparkles size={14} className="text-accent" />
                  {t.L('AI explanation', 'ការពន្យល់ដោយ AI')}
                </p>
                {report.aiText && !report.streaming && (
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={onAskAi}
                    className="v2-press cursor-pointer rounded-full bg-surface px-3 py-1 text-xs font-medium text-accent transition-colors hover:bg-fg/10 disabled:opacity-50"
                  >
                    {t.L('Regenerate with AI', 'បង្កើតឡើងវិញដោយ AI')}
                  </button>
                )}
              </div>

              {quotaReached ? (
                <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-sm">
                  <p className="font-semibold text-fg">
                    {t.L('Daily AI limit reached', 'បានប្រើប្រាស់កូតា AI ប្រចាំថ្ងៃអស់ហើយ')}
                  </p>
                  <p className="mt-1 text-xs text-fg2">
                    {t.L(
                      'Upgrade your plan with Bakong KHQR for more daily AI questions.',
                      'ដំឡើងគម្រោងតាម Bakong KHQR ដើម្បីទទួលបានសំណួរ AI ច្រើនជាងមុនក្នុងមួយថ្ងៃ។',
                    )}
                  </p>
                  <Link
                    href="/billing"
                    className="v2-press mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-medium text-on-accent"
                  >
                    {t.L('Upgrade plan', 'ដំឡើងគម្រោង')} →
                  </Link>
                </div>
              ) : report.aiText ? (
                <MarkdownText content={report.aiText} className="mt-2" />
              ) : report.streaming ? (
                <p className="mt-2 text-fg2">{t.L('AI is writing…', 'AI កំពុងសរសេរ…')}</p>
              ) : (
                <div className="mt-3 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-fg2">
                    {t.L(
                      'Ask AI to explain this weather for your field (uses 1 daily AI question).',
                      'សួរ AI ឲ្យពន្យល់អាកាសធាតុនេះសម្រាប់ដីរបស់អ្នក (គិតជា ១ សំណួរ AI ប្រចាំថ្ងៃ)។',
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={onAskAi}
                    className="v2-press inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-on-accent transition-opacity hover:opacity-95 disabled:opacity-50"
                  >
                    <IconSparkles size={16} />
                    {t.L('Ask AI', 'សួរ AI')}
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="mt-2 text-sm font-medium text-[var(--lvc-red)]">
                  {error}
                </p>
              )}
              {report.sources.length > 0 && <SourceCitations sources={report.sources} compact />}
            </div>
          </>
        ) : (
          <p className="rounded-xl bg-well px-4 py-3 text-sm leading-relaxed text-fg2">
            {t.L(
              'Choose your farm on the map above, then tap Check my field to see its soil and weather.',
              'ជ្រើសទីតាំងដីលើផែនទីខាងលើ រួចចុច «ពិនិត្យដីរបស់ខ្ញុំ» ដើម្បីមើលដី និងអាកាសធាតុ។',
            )}
          </p>
        )}
      </div>

      {report && cycle && (
        <>
          <CropGrowthTimeline
            plantingDate={report.plantingDate}
            flowerDays={cycle.flower}
            harvestDays={cycle.harvest}
            cropLabel={lang === 'kh' ? report.crop.nameKh : report.crop.nameEn}
          />
          <p className="mt-2 text-xs leading-relaxed text-fg2">
            {t.L(
              'Usual number of days only. Your variety and field may differ.',
              'នេះជាចំនួនថ្ងៃធម្មតាប៉ុណ្ណោះ។ ពូជ និងដីរបស់អ្នកអាចខុសពីនេះ។',
            )}
          </p>
        </>
      )}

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

      {adv?.bestSprayWindows && (
        <div className="mt-5">
          <h3 className="font-semibold">
            {t.L('Daylight hours within the spraying limits (48h)', 'ម៉ោងថ្ងៃក្នុងកម្រិតអាចបាញ់ថ្នាំ (៤៨ ម៉ោង)')}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-fg2">
            {t.L(
              'We check only wind, gusts, rain, heat and daylight. Follow the product label, and check the wind in your field.',
              'យើងពិនិត្យតែខ្យល់ ខ្យល់កន្ត្រាក់ ភ្លៀង កម្ដៅ និងពន្លឺថ្ងៃ។ សូមធ្វើតាមស្លាកផលិតផល ហើយពិនិត្យខ្យល់នៅចម្ការ។',
            )}
          </p>
          {adv.bestSprayWindows.length === 0 ? (
            <p className="mt-2 rounded-xl border border-hair bg-well p-3 text-sm">
              {t.L('No suitable time was found in the next 48 hours.', 'រកមិនឃើញម៉ោងសមស្របក្នុង ៤៨ ម៉ោងខាងមុខទេ។')}
            </p>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {adv.bestSprayWindows.slice(0, 4).map((w) => (
                <div key={`${w.startTime}-${w.endTime}`} className="rounded-xl border border-hair bg-well p-3 text-xs">
                  <span className="font-semibold text-fg">
                    {w.startTime.slice(5, 16).replace('T', ' ')} → {w.endTime.slice(11, 16)}
                  </span>
                  <p className="mt-1.5 text-fg2">
                    {t.L('Wind', 'ខ្យល់')} {t.num(w.avgWindKph, 1)}
                    {w.maxGustKph !== undefined && ` · ${t.L('gusts', 'ខ្យល់កន្ត្រាក់')} ${t.num(w.maxGustKph, 1)}`} {t.L('km/h', 'គ.ម/ម៉')} · {t.L('Rain', 'ភ្លៀង')}{' '}
                    {t.num(w.maxRainProbPct, 0)}% · {t.num(w.avgTempC, 1)}°C
                  </p>
                </div>
              ))}
            </div>
          )}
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
