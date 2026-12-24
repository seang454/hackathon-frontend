import Link from 'next/link';
import type { CSSProperties } from 'react';
import { IconChevronRight, IconSparkles } from '@/components/ui/Icons';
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
  province: Name & { code: string };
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

interface CropBaseline {
  minTPerHa: number;
  maxTPerHa: number;
  flowerDays: number;
  harvestDays: number;
}

/** Cambodia MAFF / NIS 2023 Agricultural Census baseline yields (tonnes/ha) & cycle lengths. */
const CROP_BASELINES: Record<string, CropBaseline> = {
  RICE_WET: { minTPerHa: 3.1, maxTPerHa: 3.8, flowerDays: 85, harvestDays: 120 },
  RICE_DRY: { minTPerHa: 4.2, maxTPerHa: 5.0, flowerDays: 75, harvestDays: 105 },
  CASSAVA: { minTPerHa: 21.0, maxTPerHa: 27.0, flowerDays: 150, harvestDays: 270 },
  CORN: { minTPerHa: 4.0, maxTPerHa: 5.2, flowerDays: 60, harvestDays: 95 },
  MAIZE: { minTPerHa: 4.0, maxTPerHa: 5.2, flowerDays: 60, harvestDays: 95 },
  PEPPER: { minTPerHa: 2.5, maxTPerHa: 3.6, flowerDays: 120, harvestDays: 180 },
  CASHEW: { minTPerHa: 1.0, maxTPerHa: 1.5, flowerDays: 90, harvestDays: 150 },
  MANGO: { minTPerHa: 9.0, maxTPerHa: 13.0, flowerDays: 65, harvestDays: 125 },
  VEGETABLES: { minTPerHa: 11.0, maxTPerHa: 15.0, flowerDays: 30, harvestDays: 55 },
  VEGETABLE: { minTPerHa: 11.0, maxTPerHa: 15.0, flowerDays: 30, harvestDays: 55 },
};

interface AgroZoneInfo {
  id: 'tonle_sap' | 'mekong' | 'coastal' | 'plateau';
  nameEn: string;
  nameKh: string;
  bestCropsEn: string[];
  bestCropsKh: string[];
  goodKeys: string[];
  avoidKeys: string[];
  noteEn: string;
  noteKh: string;
}

/** Official Cambodia MAFF / NIS 4 Agro-Ecological Zones mapped by 2-digit province code. */
function getAgroZone(provinceCode: string): AgroZoneInfo {
  const code = provinceCode.padStart(2, '0');
  if (['07', '09', '18', '23'].includes(code)) {
    return {
      id: 'coastal',
      nameEn: 'Coastal Agro-Ecological Zone',
      nameKh: 'តំបន់កសិ-អេកូឡូស៊ីឆ្នេរសមុទ្រ',
      bestCropsEn: ['Pepper', 'Durian', 'Coconut', 'Pineapple', 'Cashew', 'Wet Rice'],
      bestCropsKh: ['ម្រេច', 'ទុរេន', 'ដូង', 'ម្នាស់', 'ស្វាយចន្ទី', 'ស្រូវវស្សា'],
      goodKeys: ['PEPPER', 'DURIAN', 'COCONUT', 'PINEAPPLE', 'CASHEW', 'RICE_WET', 'MANGO', 'LONGAN', 'ម្រេច', 'ទុរេន', 'ដូង', 'ម្នាស់', 'ស្វាយចន្ទី', 'ស្រូវ'],
      avoidKeys: ['COFFEE', 'AVOCADO', 'WHEAT', 'STRAWBERRY', 'កាហ្វេ', 'ប័រ', 'ស្ត្របឺរី'],
      noteEn: 'High coastal rainfall & humidity favor perennial fruit trees, pepper, and wet-season rice; highland cool-climate crops perform poorly.',
      noteKh: 'តំបន់ឆ្នេរមានភ្លៀង និងសំណើមខ្ពស់ សមស្របសម្រាប់ម្រេច ទុរេន ដូង ម្នាស់ និងស្រូវវស្សា ប៉ុន្តែមិនសមស្របសម្រាប់ដំណាំអាកាសធាតុត្រជាក់ដូចជាកាហ្វេ ឬប័រទេ។',
    };
  }
  if (['10', '11', '13', '16', '19'].includes(code)) {
    return {
      id: 'plateau',
      nameEn: 'Plateau & Mountain Zone',
      nameKh: 'តំបន់ខ្ពង់រាប និងភ្នំ',
      bestCropsEn: ['Cashew', 'Cassava', 'Rubber', 'Coffee', 'Avocado', 'Durian', 'Corn'],
      bestCropsKh: ['ស្វាយចន្ទី', 'ដំឡូងមី', 'កៅស៊ូ', 'កាហ្វេ', 'ប័រ', 'ទុរេន', 'ពោត'],
      goodKeys: ['CASHEW', 'CASSAVA', 'RUBBER', 'COFFEE', 'AVOCADO', 'DURIAN', 'CORN', 'MAIZE', 'PEPPER', 'ស្វាយចន្ទី', 'ដំឡូងមី', 'កៅស៊ូ', 'កាហ្វេ', 'ប័រ', 'ទុរេន', 'ពោត'],
      avoidKeys: ['RICE_DRY', 'LOTUS', 'WATER_SPINACH', 'ស្រូវប្រាំង', 'ឈូក'],
      noteEn: 'Volcanic red basalt & upland soils excel for cashew, cassava, rubber, coffee, avocado, and durian; flooded dry-season paddy rice is limited to irrigated valleys.',
      noteKh: 'ដីក្រហមបាសាល់ និងដីខ្ពង់រាបសមស្របខ្លាំងសម្រាប់ស្វាយចន្ទី ដំឡូងមី កៅស៊ូ កាហ្វេ ប័រ និងទុរេន ប៉ុន្តែស្រូវប្រាំងមិនសមស្របលើដីចំណោតដែលគ្មានទឹកស្រោចស្រពទេ។',
    };
  }
  if (['01', '02', '04', '06', '15', '17', '22', '24'].includes(code)) {
    return {
      id: 'tonle_sap',
      nameEn: 'Tonle Sap Plain Zone',
      nameKh: 'តំបន់វាលទំនាបបឹងទន្លេសាប',
      bestCropsEn: ['Wet Rice', 'Dry Rice', 'Cassava', 'Corn', 'Longan', 'Mango'],
      bestCropsKh: ['ស្រូវវស្សា', 'ស្រូវប្រាំង', 'ដំឡូងមី', 'ពោត', 'មៀន/មាន', 'ស្វាយ'],
      goodKeys: ['RICE_WET', 'RICE_DRY', 'CASSAVA', 'CORN', 'MAIZE', 'LONGAN', 'MANGO', 'VEGETABLE', 'CASHEW', 'ស្រូវ', 'ដំឡូងមី', 'ពោត', 'មៀន', 'មាន', 'ស្វាយ', 'បន្លែ'],
      avoidKeys: ['COFFEE', 'AVOCADO', 'TEA', 'STRAWBERRY', 'កាហ្វេ', 'ប័រ', 'តែ', 'ស្ត្របឺរី'],
      noteEn: 'Fertile alluvial plains ideal for Cambodia’s rice bowl, cassava, corn, mango, and Pailin longan; cool highland crops (coffee, avocado) are unsuitable.',
      noteKh: 'វាលទំនាបមានជីជាតិល្អសម្រាប់ស្រូវ ដំឡូងមី ពោត ស្វាយ និងផ្លែមៀន ប៉ុន្តែដំណាំតំបន់ត្រជាក់ដូចជាកាហ្វេ និងប័រមិនសមស្របទេ។',
    };
  }
  return {
    id: 'mekong',
    nameEn: 'Mekong Plain Zone',
    nameKh: 'តំបន់វាលទំនាបទន្លេមេគង្គ',
    bestCropsEn: ['Wet Rice', 'Dry Rice', 'Vegetables', 'Corn', 'Mango', 'Cashew'],
    bestCropsKh: ['ស្រូវវស្សា', 'ស្រូវប្រាំង', 'បន្លែ', 'ពោត', 'ស្វាយ', 'ស្វាយចន្ទី'],
    goodKeys: ['RICE_WET', 'RICE_DRY', 'VEGETABLE', 'CORN', 'MAIZE', 'MANGO', 'CASHEW', 'CASSAVA', 'BANANA', 'LONGAN', 'ស្រូវ', 'បន្លែ', 'ពោត', 'ស្វាយ', 'ចេក', 'មៀន', 'មាន'],
    avoidKeys: ['COFFEE', 'AVOCADO', 'STRAWBERRY', 'TEA', 'កាហ្វេ', 'ប័រ', 'ស្ត្របឺរី', 'តែ'],
    noteEn: 'River-fed lowlands ideal for rice, vegetables, corn, and fruit orchards; highland cool-climate crops cannot thrive in lowland heat.',
    noteKh: 'វាលទំនាបតាមដងទន្លេសមស្របសម្រាប់ស្រូវ បន្លែ ពោត និងដំណាំហូបផ្លែ ប៉ុន្តែដំណាំតំបន់ភ្នំត្រជាក់ (កាហ្វេ ប័រ) មិនសមស្របនឹងកម្ដៅវាលទំនាបទេ។',
  };
}

function computeOpenDataPrediction(report: LiveHarvestReport) {
  const key = report.crop.code.toUpperCase();
  const cropTokens = `${key} ${report.crop.nameEn.toUpperCase()} ${report.crop.nameKh}`;
  const zone = getAgroZone(report.province.code);
  const isZoneAvoid = zone.avoidKeys.some((k) => cropTokens.includes(k));
  const isZoneGood = zone.goodKeys.some((k) => cropTokens.includes(k));

  const base =
    CROP_BASELINES[key] ??
    Object.entries(CROP_BASELINES).find(([k]) => key.includes(k))?.[1] ??
    { minTPerHa: 3.5, maxTPerHa: 4.8, flowerDays: 75, harvestDays: 110 };

  let score = report.water === 'irrigation' ? 86 : 78;
  if (isZoneAvoid) score -= 42;
  else if (isZoneGood) score += 6;
  else score -= 6;

  const adv = report.advisory;
  if (adv) {
    const stress = (adv.cropStressLevel ?? '').toUpperCase();
    if (stress === 'LOW') score += 6;
    else if (stress === 'MODERATE' || stress === 'MEDIUM') score -= 8;
    else if (stress === 'HIGH' || stress === 'SEVERE') score -= 18;

    const soil = adv.irrigation?.rootSoilMoisture;
    const minSoil = adv.crop?.minSoilMoisture;
    if (typeof soil === 'number' && typeof minSoil === 'number') {
      if (soil >= minSoil) score += 5;
      else score -= report.water === 'rain' ? 14 : 4;
    }

    const riskCount = adv.fieldRisksEn?.length ?? 0;
    score -= Math.min(12, riskCount * 4);
  }

  const suitability = Math.max(18, Math.min(98, Math.round(score)));
  const verdict: 'suitable' | 'caution' | 'not_recommended' =
    isZoneAvoid || suitability < 50 ? 'not_recommended' : suitability >= 72 ? 'suitable' : 'caution';

  const factor = 0.65 + (suitability / 100) * 0.42;
  const minPerHa = base.minTPerHa * factor;
  const maxPerHa = base.maxTPerHa * factor;

  return {
    zone,
    verdict,
    isZoneAvoid,
    suitability,
    minPerHa,
    maxPerHa,
    minTotal: minPerHa * report.area,
    maxTotal: maxPerHa * report.area,
    flowerDays: base.flowerDays,
    harvestDays: base.harvestDays,
  };
}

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
  const day = new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH-u-nu-khmr' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const planting = report ? Date.parse(`${report.plantingDate}T00:00:00Z`) : null;
  const pred = report ? computeOpenDataPrediction(report) : null;
  const milestones = [
    { title: t.L('Plant', 'ដាំដុះ'), days: 0 },
    { title: t.L('Flowering', 'ចេញផ្កា'), days: pred?.flowerDays ?? 75 },
    { title: t.L('Harvest', 'ប្រមូលផល'), days: pred?.harvestDays ?? 115 },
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
          {t.L('Live telemetry', 'ទិន្នន័យផ្ទាល់')}
        </p>
      </header>

      <div aria-live="polite" className="mt-4">
        {report ? (
          <>
            <p className="text-sm font-medium text-fg2">{fieldName}</p>

            {/* Instant Open-Data Yield & Suitability Prediction (0 AI quota used) */}
            {pred && (
              <div className="mt-3 grid gap-3 sm:grid-cols-[1.25fr_1fr]">
                <div className="rounded-xl border border-accent/25 bg-accent/8 p-4">
                  <p className="text-[12px] font-medium text-accent">
                    {t.L('Estimated harvest (Open Data)', 'ទិន្នផលប៉ាន់ស្មាន (ទិន្នន័យផ្ទាល់)')}
                  </p>
                  {report.crop.code === 'CUSTOM' ? (
                    <>
                      <p className="mt-1 text-[20px] font-semibold leading-snug text-fg">
                        {lang === 'kh' ? report.crop.nameKh : report.crop.nameEn}
                      </p>
                      <p className="mt-1 text-xs text-fg2">
                        {t.L(
                          'Live soil & weather telemetry is ready below. Click "Ask AI to generate" for a tailored yield estimate for this custom crop.',
                          'ទិន្នន័យដី និងអាកាសធាតុផ្ទាល់រួចរាល់ខាងក្រោម។ ចុច "សួរ AI វិភាគដំណាំ" ដើម្បីទទួលការប៉ាន់ស្មានទិន្នផលសម្រាប់ដំណាំនេះ។',
                        )}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 text-[26px] font-semibold leading-tight tracking-tight text-fg tabular-nums sm:text-[30px]">
                        {t.num(pred.minTotal, 1)} – {t.num(pred.maxTotal, 1)}{' '}
                        <span className="text-[15px] font-medium text-fg2">{t.L('tonnes', 'តោន')}</span>
                      </p>
                      <p className="mt-1 text-xs text-fg2">
                        {t.L(
                          `${t.num(pred.minPerHa, 1)} – ${t.num(pred.maxPerHa, 1)} t/ha · Adjusted by live soil & weather`,
                          `${t.num(pred.minPerHa, 1)} – ${t.num(pred.maxPerHa, 1)} តោន/ហិកតា · គណនាតាមសំណើមដី និងអាកាសធាតុផ្ទាល់`,
                        )}
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-hair bg-well p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-medium text-fg2">
                      {t.L('Field suitability', 'ភាពសមស្របដី និងអាកាសធាតុ')}
                    </p>
                    <span
                      className="rounded-[6px] px-2 py-0.5 text-xs font-medium tabular-nums"
                      style={{
                        background:
                          pred.suitability >= 75
                            ? 'var(--lvb-green)'
                            : pred.suitability >= 55
                              ? 'var(--lvb-yellow)'
                              : 'var(--lvb-red)',
                        color:
                          pred.suitability >= 75
                            ? 'var(--lvc-green)'
                            : pred.suitability >= 55
                              ? 'var(--lvc-yellow)'
                              : 'var(--lvc-red)',
                      }}
                    >
                      {t.num(pred.suitability)}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full transition-[width] duration-300 ease-out"
                      style={{
                        width: `${pred.suitability}%`,
                        background:
                          pred.suitability >= 75
                            ? 'var(--lvc-green)'
                            : pred.suitability >= 55
                              ? 'var(--lvc-yellow)'
                              : 'var(--lvc-red)',
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-fg2">
                    {adv?.currentVpdKpa !== null && adv?.currentVpdKpa !== undefined
                      ? t.L(
                          `VPD ${t.num(adv.currentVpdKpa, 2)} kPa · Optimal ${t.num(report.crop.minTempC)}–${t.num(report.crop.maxTempC)}°C`,
                          `VPD ${t.num(adv.currentVpdKpa, 2)} kPa · សីតុណ្ហភាពសមស្រប ${t.num(report.crop.minTempC)}–${t.num(report.crop.maxTempC)}°C`,
                        )
                      : t.L(
                          `Optimal ${t.num(report.crop.minTempC)}–${t.num(report.crop.maxTempC)}°C · Water need ${t.num(report.crop.dailyWaterNeedMm, 1)} mm/day`,
                          `សីតុណ្ហភាពសមស្រប ${t.num(report.crop.minTempC)}–${t.num(report.crop.maxTempC)}°C · ត្រូវការទឹក ${t.num(report.crop.dailyWaterNeedMm, 1)} ម.ម/ថ្ងៃ`,
                        )}
                  </p>
                </div>
              </div>
            )}

            {/* Open-Data Location & Crop Suitability Verdict + Best Crops for Zone */}
            {pred && (
              <div
                className="mt-3 rounded-xl border border-hair p-4"
                style={{
                  background:
                    pred.verdict === 'suitable'
                      ? 'var(--lvb-green)'
                      : pred.verdict === 'caution'
                        ? 'var(--lvb-yellow)'
                        : 'var(--lvb-red)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className="flex items-center gap-2 text-sm font-medium"
                    style={{
                      color:
                        pred.verdict === 'suitable'
                          ? 'var(--lvc-green)'
                          : pred.verdict === 'caution'
                            ? 'var(--lvc-yellow)'
                            : 'var(--lvc-red)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{
                        background:
                          pred.verdict === 'suitable'
                            ? 'var(--lvc-green)'
                            : pred.verdict === 'caution'
                              ? 'var(--lvc-yellow)'
                              : 'var(--lvc-red)',
                      }}
                    />
                    {pred.verdict === 'suitable'
                      ? t.L('Suitable to plant at this location', 'សមស្របសម្រាប់ដាំដុះនៅទីតាំងនេះ')
                      : pred.verdict === 'caution'
                        ? t.L('Possible with care / irrigation needed', 'អាចដាំបាន ប៉ុន្តែត្រូវប្រុងប្រយ័ត្ន និងត្រូវការទឹកស្រោចស្រព')
                        : t.L('Not recommended for this location', 'មិនសមស្របសម្រាប់ដាំដុះនៅទីតាំងនេះទេ')}
                  </p>
                  <span className="rounded-[6px] bg-surface/85 px-2.5 py-0.5 text-[12px] font-medium text-fg">
                    {lang === 'kh' ? pred.zone.nameKh : pred.zone.nameEn}
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-fg">
                  {pred.verdict === 'not_recommended' && pred.isZoneAvoid
                    ? t.L(
                        `${report.crop.nameEn} is poorly suited to the ${pred.zone.nameEn}. ${pred.zone.noteEn}`,
                        `ដំណាំ ${report.crop.nameKh} មិនសមស្របនឹង${pred.zone.nameKh}ទេ។ ${pred.zone.noteKh}`,
                      )
                    : lang === 'kh'
                      ? pred.zone.noteKh
                      : pred.zone.noteEn}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-medium text-fg2">
                    {t.L('Best crops for this area:', 'ដំណាំសមស្របបំផុតសម្រាប់តំបន់នេះ៖')}
                  </span>
                  {(lang === 'kh' ? pred.zone.bestCropsKh : pred.zone.bestCropsEn).map((name) => (
                    <span
                      key={name}
                      className="rounded-[6px] border border-hair bg-surface/85 px-2 py-0.5 text-[12px] font-medium text-fg"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}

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

            <div className="mt-3 rounded-xl border border-hair bg-well p-4 text-[15px] leading-relaxed">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-fg2">
                  <IconSparkles size={14} className="text-accent" />
                  {t.L('AI yield & agronomy estimate', 'ការប៉ាន់ស្មានទិន្នផលដោយ AI')}
                </p>
                {report.aiText && !report.streaming && (
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={onAskAi}
                    className="v2-press cursor-pointer rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-accent hover:bg-fg/10 disabled:opacity-50"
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
                      'Upgrade your plan with Bakong KHQR for up to 50 or 500 daily AI questions.',
                      'ដំឡើងគម្រោងតាម Bakong KHQR ដើម្បីទទួលបាន ៥០ ឬ ៥០០ សំណួរ AI ក្នុងមួយថ្ងៃ។',
                    )}
                  </p>
                  <Link
                    href="/billing"
                    className="v2-press mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-on-accent"
                  >
                    {t.L('Upgrade plan', 'ដំឡើងគម្រោង')} →
                  </Link>
                </div>
              ) : report.aiText ? (
                <MarkdownText content={report.aiText} className="mt-2" />
              ) : report.streaming ? (
                <p className="mt-2 text-fg2">{t.L('Generating live AI estimate…', 'កំពុងបង្កើតការប៉ាន់ស្មានដោយ AI…')}</p>
              ) : (
                <div className="mt-3 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-fg2">
                    {t.L(
                      'Open-data telemetry is loaded above. Click to generate a tailored AI yield & risk estimate (counts as 1 AI question).',
                      'ទិន្នន័យផ្ទាល់ត្រូវបានបង្ហាញខាងលើ។ ចុចដើម្បីឱ្យ AI វិភាគទិន្នផល និងហានិភ័យដំណាំ (រាប់ជា ១ សំណួរ AI)។',
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={onAskAi}
                    className="v2-press inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent shadow-sm hover:opacity-95 disabled:opacity-50"
                  >
                    <IconSparkles size={16} />
                    {t.L('Ask AI to generate', 'សួរ AI វិភាគដំណាំ')}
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
