import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { AnimatedTabPanel, SlidingPillTabs } from '@/components/motion';
import { IconChevronRight } from '@/components/ui/Icons';
import { LoadingLines } from '@/components/ui/SolidCard';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
import { BACKUP_NUMBERS, type CropNumbers } from '@/lib/domain/cropNumbers';
import { fieldFacts, weekFacts, type FieldFacts, type RawForecast } from '@/lib/domain/fieldFacts';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Bilingual } from '@/types/domain';
import { CropGrowthTimeline } from './CropGrowthTimeline';
import { FieldActions, type SaveState } from './FieldActions';
import { FieldAi, type AiDraft } from './FieldAi';
import { IncomeCalculator, type IncomeDraft } from './IncomeCalculator';
import { WeekCheck, type FloodRisk } from './WeekCheck';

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
  /** Counts the checks, so each one loads fresh data and an old answer never lands in a new report. */
  id: number;
  /** The place at the moment of the check. The map may have moved on since. */
  place: Bilingual;
  locationCode: string;
  /** Only the name. Crop limits come from the advisory, so a crop without a profile never gets invented ones. */
  crop: Pick<CropProfile, 'code' | 'nameEn' | 'nameKh'>;
  plantingDate: string;
  water: 'rain' | 'irrigation';
  area: number;
  advisory: CropAdvisory | null;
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

const STRESS: Record<string, Bilingual> = {
  LOW: { en: 'Low', kh: 'ទាប' },
  MODERATE: { en: 'Medium', kh: 'មធ្យម' },
  HIGH: { en: 'High', kh: 'ខ្ពស់' },
};
const DRYING: Record<string, Bilingual> = {
  IDEAL: { en: 'Good', kh: 'ល្អ' },
  MODERATE: { en: 'Fair', kh: 'មធ្យម' },
  POOR: { en: 'Poor', kh: 'មិនល្អ' },
};

/** Lowest wind and heat limits of the farm profiles: 10 km/h and 33°C. */
const STRICTEST_SPRAY_CROP = 'VEGETABLES';

interface Soil {
  ph: number | null;
  clayPct: number | null;
  sandPct: number | null;
}
/** Usual names for soil acidity, from the lowest pH up. */
const ACIDITY: { below: number; name: Bilingual }[] = [
  { below: 5.1, name: { en: 'very acid', kh: 'អាស៊ីតខ្លាំងណាស់' } },
  { below: 5.6, name: { en: 'strongly acid', kh: 'អាស៊ីតខ្លាំង' } },
  { below: 6.1, name: { en: 'medium acid', kh: 'អាស៊ីតមធ្យម' } },
  { below: 6.6, name: { en: 'slightly acid', kh: 'អាស៊ីតបន្តិច' } },
  { below: 7.4, name: { en: 'neutral', kh: 'ណឺត' } },
  { below: 15, name: { en: 'alkaline', kh: 'អាល់កាឡាំង' } },
];

type Tab = 'week' | 'income' | 'ai';

export function HarvestPreview({
  report,
  loading,
  error,
  ai,
  income,
  onIncome,
  save,
  onSave,
  signedIn,
  className,
}: {
  report: LiveHarvestReport | null;
  loading: boolean;
  error: string | null;
  ai: { busy: boolean; quotaReached: boolean; error: string | null; draft: AiDraft; onDraft: (draft: AiDraft) => void; onAsk: () => void };
  income: IncomeDraft;
  onIncome: (draft: IncomeDraft) => void;
  save: SaveState;
  onSave: () => void;
  signedIn: boolean;
  className: string;
}) {
  const { t, lang } = useLanguage();
  const [tab, setTab] = useState<Tab>('week');
  const { printing, print } = usePrinting();
  const code = report?.locationCode;
  const forecast = useResource(report ? `crop-forecast:${report.id}:${code}` : null, () =>
    getJson<RawForecast>(`/weather/forecast?code=${encodeURIComponent(code!)}`),
  );
  const flood = useResource(report ? `crop-flood:${report.id}:${code}` : null, () =>
    getJson<FloodRisk>(`/alerts/flood-risk?code=${encodeURIComponent(code!)}`),
  );
  const raw = forecast.fresh ? forecast.data! : null;
  // Spraying and drying hours depend on the weather, so they work for every crop. Spraying then uses our strictest limits.
  const custom = report?.crop.code === 'CUSTOM';
  const sprayAny = useResource(custom ? `crop-spray:${report!.id}:${code}` : null, () =>
    getJson<SprayWindow[]>(`/agriculture/spray-windows?code=${encodeURIComponent(code!)}&crop=${STRICTEST_SPRAY_CROP}`),
  );
  const dryingAny = useResource(custom ? `crop-drying:${report!.id}:${code}` : null, () =>
    getJson<DryingWindow[]>(`/agriculture/drying-windows?code=${encodeURIComponent(code!)}`),
  );
  const numbers = useResource(report ? 'crop-numbers' : null, () => getJson<CropNumbers>('/agriculture/numbers'));
  // The soil map is per commune. A whole district or province has no single soil.
  const soil = useResource(code?.length === 6 ? `crop-soil:${code}` : null, () => getJson<Soil>(`/agriculture/soil?code=${code}`));
  const topsoil = code?.length === 6 && soil.fresh && soil.data!.ph !== null ? soil.data! : null;
  const week = raw ? weekFacts(raw, Date.now()) : forecast.loading ? undefined : null;

  const adv = report?.advisory;
  const spray = custom ? (sprayAny.fresh ? sprayAny.data : undefined) : adv?.bestSprayWindows;
  const drying = custom ? (dryingAny.fresh ? dryingAny.data : undefined) : adv?.dryingWindows;
  const cycle = report ? CYCLE_DAYS[report.crop.code.toUpperCase()] : undefined;
  const facts: FieldFacts | null = adv
    ? {
        et0Mm: adv.irrigation?.todayEt0Mm ?? null,
        rain24hMm: adv.irrigation?.next24hRainMm ?? null,
        soilMoisture: adv.irrigation?.rootSoilMoisture ?? null,
      }
    : raw && custom
      ? fieldFacts(raw, Date.now())
      : null;
  const risks = adv ? (lang === 'kh' ? adv.fieldRisksKh : adv.fieldRisksEn) : [];
  const fieldName = report
    ? [t.pick(report.place), lang === 'kh' ? report.crop.nameKh : report.crop.nameEn, `${t.num(report.area, Number.isInteger(report.area) ? 0 : 2)} ${t.L('ha', 'ហិកតា')}`].join(' · ')
    : '';
  const shareText = [
    fieldName,
    week && week.rainMm !== null && week.hottest
      ? t.L(
          `Next ${week.days.length} days: rain ${t.num(week.rainMm, 1)} mm, hottest ${t.num(week.hottest.maxTempC)}°C on ${t.date(week.hottest.date)}.`,
          `${t.num(week.days.length)} ថ្ងៃខាងមុខ៖ ភ្លៀង ${t.num(week.rainMm, 1)} ម.ម ក្ដៅបំផុត ${t.num(week.hottest.maxTempC)}°C ${t.date(week.hottest.date)}។`,
        )
      : '',
    t.L('Open-Meteo model estimate, not an official warning.', 'ការប៉ាន់ស្មានតាមម៉ូដែល Open-Meteo មិនមែនជាការព្រមានផ្លូវការទេ។'),
  ]
    .filter(Boolean)
    .join('\n');

  const tabs = [
    { value: 'week' as const, label: t.L('This week', 'សប្ដាហ៍នេះ') },
    { value: 'income' as const, label: t.L('Harvest & income', 'ផល និងចំណូល') },
    { value: 'ai' as const, label: t.L('AI & photo', 'AI និងរូបថត') },
  ];

  if (!report) {
    return (
      <section aria-labelledby="harvest-title" className={`${className} print:hidden`}>
        <h2 id="harvest-title" className="text-lg font-semibold leading-relaxed">{t.L('Weather at your field', 'អាកាសធាតុនៅដីរបស់អ្នក')}</h2>
        <p className="mt-4 rounded-2xl bg-well px-4 py-3 text-sm leading-relaxed text-fg2">
          {t.L(
            'Choose your farm on the map above, then tap Check my field to see its soil and weather.',
            'ជ្រើសទីតាំងដីលើផែនទីខាងលើ រួចចុច «ពិនិត្យដីរបស់ខ្ញុំ» ដើម្បីមើលដី និងអាកាសធាតុ។',
          )}
        </p>
      </section>
    );
  }

  const weekPanel = (
    <div>
      {error && <p role="alert" className="mb-3 rounded-2xl bg-[var(--lvb-red)] px-4 py-3 text-sm font-medium leading-relaxed text-[var(--lvc-red)]">{error}</p>}
      <WeekCheck week={week} onRetry={forecast.retry} flood={flood} area={report.area} cropMaxC={adv?.crop.maxTempC} isRice={report.crop.code.startsWith('RICE')} />
      <div className="mt-3 rounded-2xl border border-hair bg-well p-4 text-sm leading-relaxed">
        {custom ? (
          <p>
            {t.L(
              `For ${report.crop.nameEn} we show the weather, spraying hours and drying days. We have no checked heat or water limits for this crop yet, so heat stress, watering advice and the growth timeline are left out. You can ask the AI about them.`,
              `សម្រាប់ «${report.crop.nameKh}» យើងបង្ហាញអាកាសធាតុ ម៉ោងបាញ់ថ្នាំ និងថ្ងៃហាលកសិផល។ យើងមិនទាន់មានកម្រិតកម្ដៅ និងទឹកដែលបានផ្ទៀងផ្ទាត់សម្រាប់ដំណាំនេះទេ ដូច្នេះមិនបង្ហាញភាពតានតឹងពីកម្ដៅ ដំបូន្មានស្រោចទឹក និងកាលវិភាគលូតលាស់ទេ។ អ្នកអាចសួរ AI អំពីរឿងទាំងនេះ។`,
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
            'We do not predict your harvest or say if a place suits a crop. Ask your local agriculture office.',
            'យើងមិនព្យាករណ៍ទិន្នផល ឬប្រាប់ថាទីតាំងសមនឹងដំណាំឬទេ។ សូមសួរការិយាល័យកសិកម្មមូលដ្ឋាន។',
          )}
        </p>
      </div>

      {loading && !adv && <div className="mt-3"><LoadingLines lines={2} height={56} label={t.L('Loading field data…', 'កំពុងផ្ទុកទិន្នន័យដីដាំដុះ…')} /></div>}
      {facts && (
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {adv && (
            <Metric
              label={t.L('Crop stress', 'ភាពតានតឹងដំណាំ')}
              value={STRESS[adv.cropStressLevel ?? ''] ? t.pick(STRESS[adv.cropStressLevel!]) : '–'}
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

      {topsoil && (
        <div className="mt-3 rounded-2xl border border-hair p-4 text-sm leading-relaxed">
          <h3 className="font-semibold">{t.L('Soil of this commune (map estimate)', 'ដីក្នុងឃុំ/សង្កាត់នេះ (ការប៉ាន់ស្មានតាមផែនទី)')}</h3>
          <p>
            {t.L(
              `Acidity: pH ${t.num(topsoil.ph, 1)}, ${t.pick(ACIDITY.find(({ below }) => topsoil.ph! < below)!.name)} · Clay ${t.num(topsoil.clayPct)}% · Sand ${t.num(topsoil.sandPct)}%`,
              `ជាតិអាស៊ីត៖ pH ${t.num(topsoil.ph, 1)} ${t.pick(ACIDITY.find(({ below }) => topsoil.ph! < below)!.name)} · ដីឥដ្ឋ ${t.num(topsoil.clayPct)}% · ដីខ្សាច់ ${t.num(topsoil.sandPct)}%`,
            )}
          </p>
          <p className="text-[13px] text-fg2">
            {t.L('Not a soil test. One middle value for the whole commune, top 30 cm. Your field can differ. Source: ', 'មិនមែនជាការធ្វើតេស្តដីទេ។ នេះជាតម្លៃកណ្ដាលមួយសម្រាប់ឃុំទាំងមូល ជម្រៅ ៣០ ស.ម ខាងលើ។ ដីរបស់អ្នកអាចខុសពីនេះ។ ប្រភព៖ ')}
            <a href="https://soilgrids.org" target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-2">SoilGrids, ISRIC (CC BY 4.0)</a>
          </p>
        </div>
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

      {cycle && (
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

      {spray && (
        <div className="mt-5">
          <h3 className="font-semibold">
            {t.L('Daylight hours within the spraying limits (48h)', 'ម៉ោងថ្ងៃក្នុងកម្រិតអាចបាញ់ថ្នាំ (៤៨ ម៉ោង)')}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-fg2">
            {t.L(
              'We check only wind, gusts, rain, heat and daylight. Follow the product label, and check the wind in your field.',
              'យើងពិនិត្យតែខ្យល់ ខ្យល់កន្ត្រាក់ ភ្លៀង កម្ដៅ និងពន្លឺថ្ងៃ។ សូមធ្វើតាមស្លាកផលិតផល ហើយពិនិត្យខ្យល់នៅចម្ការ។',
            )}
            {custom && t.L(' For this crop we use our strictest limits: wind and gusts up to 10 km/h, and up to 33°C.', ' សម្រាប់ដំណាំនេះ យើងប្រើកម្រិតតឹងបំផុត៖ ខ្យល់ និងខ្យល់កន្ត្រាក់មិនលើស ១០ គ.ម/ម៉ោង និងមិនលើស ៣៣°C។')}
          </p>
          {spray.length === 0 ? (
            <p className="mt-2 rounded-2xl border border-hair bg-well p-3 text-sm">
              {t.L('No suitable time was found in the next 48 hours.', 'រកមិនឃើញម៉ោងសមស្របក្នុង ៤៨ ម៉ោងខាងមុខទេ។')}
            </p>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {spray.slice(0, 4).map((w) => (
                <div key={`${w.startTime}-${w.endTime}`} className="rounded-2xl border border-hair bg-well p-3 text-xs">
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

      {drying && drying.length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold">
            {t.L('5-day sun-drying windows', 'ថ្ងៃល្អសម្រាប់ហាលកសិផល (៥ ថ្ងៃ)')}
          </h3>
          {custom && (
            <p className="mt-1 text-[13px] leading-relaxed text-fg2">
              {t.L('Only for crops that are dried in the sun.', 'សម្រាប់តែដំណាំដែលត្រូវហាលថ្ងៃប៉ុណ្ណោះ។')}
            </p>
          )}
          <div className="mt-2 space-y-2">
            {drying.slice(0, 5).map((d) => {
              const good = d.rating === 'IDEAL' || d.rating === 'GOOD';
              const poor = d.rating === 'POOR' || d.rating === 'AVOID';
              return (
                <div key={d.date} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hair bg-well px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-fg">{t.dayMonth(d.date)}</span>
                      <span className="text-fg2">
                        {t.num(d.daylightHours, 1)} {t.L('hours', 'ម៉ោង')} · {t.L('Rain', 'ភ្លៀង')} {t.num(d.maxRainProbPct, 0)}% · {t.L('Humidity', 'សំណើម')} {t.num(d.avgDaytimeHumidityPct, 0)}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-fg2">
                      {custom && d.rating === 'IDEAL'
                        ? t.L('Dry air and little chance of rain.', 'ខ្យល់ស្ងួត និងមានឱកាសភ្លៀងតិច។')
                        : lang === 'kh' ? d.adviceKh : d.adviceEn}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      background: good ? 'var(--lvb-green)' : poor ? 'var(--lvb-red)' : 'var(--lvb-yellow)',
                      color: good ? 'var(--lvc-green)' : poor ? 'var(--lvc-red)' : 'var(--lvc-yellow)',
                    }}
                  >
                    {DRYING[d.rating] ? t.pick(DRYING[d.rating]) : d.rating}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
  const incomePanel = numbers.data || numbers.error ? (
    <IncomeCalculator crop={report.crop} area={report.area} plantingDate={report.plantingDate} numbers={numbers.data ?? BACKUP_NUMBERS} draft={income} onChange={onIncome} />
  ) : (
    <LoadingLines lines={3} height={56} label={t.L('Loading the numbers…', 'កំពុងផ្ទុកលេខ…')} />
  );
  const aiPanel = (
    <FieldAi
      text={report.aiText}
      sources={report.sources}
      streaming={report.streaming}
      busy={ai.busy}
      quotaReached={ai.quotaReached}
      error={ai.error}
      draft={ai.draft}
      onDraft={ai.onDraft}
      onAsk={ai.onAsk}
    />
  );
  const part = 'mt-6 border-t border-hair pt-4 text-lg font-semibold leading-relaxed';

  return (
    <section aria-labelledby="harvest-title" className={className}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="harvest-title" className="text-lg font-semibold leading-relaxed">{t.L('Weather at your field', 'អាកាសធាតុនៅដីរបស់អ្នក')}</h2>
        <p className="text-xs text-fg2">{t.L('Open-Meteo model estimate', 'ការប៉ាន់ស្មានតាមម៉ូដែល Open-Meteo')}</p>
      </header>
      <p className="mt-2 text-sm font-medium leading-relaxed text-fg2">{fieldName}</p>
      <p className="text-[13px] leading-relaxed text-fg2">
        {t.L('Planted: ', 'ថ្ងៃដាំ៖ ')}{t.dayMonth(report.plantingDate)} {t.digits(report.plantingDate.slice(0, 4))}
        {printing && ` · ${t.L('Printed: ', 'បោះពុម្ព៖ ')}${t.dateTime(new Date(Date.now() + 7 * 3_600_000).toISOString())}`}
      </p>
      <FieldActions
        signedIn={signedIn}
        hasCommune={report.locationCode.length === 6}
        save={save}
        onSave={onSave}
        shareText={shareText}
        onPrint={print}
      />

      {printing ? (
        // Only the open tab is in the page, so a print puts the parts under each other.
        <div className="mt-4">
          {weekPanel}
          <h2 className={part}>{t.L('Harvest & income', 'ផល និងចំណូល')}</h2>
          {incomePanel}
          {report.aiText && <h2 className={part}>{t.L('AI', 'AI')}</h2>}
          {report.aiText && aiPanel}
        </div>
      ) : (
        <>
          <SlidingPillTabs label={t.L('Parts of the report', 'ផ្នែកនៃរបាយការណ៍')} options={tabs} value={tab} onChange={setTab} variant="surface" className="mt-4" />
          <AnimatedTabPanel activeKey={tab} index={tabs.findIndex((o) => o.value === tab)} className="mt-4">
            {tab === 'week' ? weekPanel : tab === 'income' ? incomePanel : aiPanel}
          </AnimatedTabPanel>
        </>
      )}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="max-w-md text-xs leading-relaxed text-fg2">
          {t.L(
            'Powered by live Open-Meteo soil/weather data and Cambodia agricultural research reports.',
            'ដំណើរការដោយទិន្នន័យដី និងអាកាសធាតុ Open-Meteo ផ្ទាល់ និងឯកសារស្រាវជ្រាវកសិកម្មកម្ពុជា។',
          )}
        </p>
        <Link href="/advice" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent print:hidden">
          {t.L('Ask the AI advisor', 'សួរជំនួយការ AI')}
          <IconChevronRight size={16} aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-well px-3.5 py-2.5">
      <dt className="truncate text-xs text-fg2">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Ctrl+P and the button both print the whole report. The page must hold it before the browser takes its picture. */
function usePrinting() {
  const [printing, setPrinting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
      clearTimeout(timer.current);
    };
  }, []);
  const print = () => {
    setPrinting(true);
    // Lets the parts that were in closed tabs finish drawing.
    timer.current = setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 500);
  };
  return { printing, print };
}
