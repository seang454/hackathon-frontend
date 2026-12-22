'use client';

import { useMemo, useRef, useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { SearchSelect, type SearchOption } from '@/components/ui/SearchSelect';
import { Segmented } from '@/components/ui/Segmented';
import { MissingNote } from '@/components/ui/SolidCard';
import { useProvinces } from '@/hooks/useWeatherData';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Name } from '@/types/api';
import { HarvestPreview, type HarvestEstimate } from './HarvestPreview';
import { PlantingCalendar } from './PlantingCalendar';

const riceTypes = {
  nonAromatic: { en: 'Non-aromatic rice', kh: 'ស្រូវមិនក្រអូប' },
  aromatic: { en: 'Aromatic rice', kh: 'ស្រូវក្រអូប' },
} as const;

const seasons = {
  wet: { en: 'Wet season', kh: 'រដូវវស្សា' },
  dry: { en: 'Dry season', kh: 'រដូវប្រាំង' },
} as const;

type RiceType = keyof typeof riceTypes;
const riceOptions: SearchOption<RiceType>[] = [
  { value: 'nonAromatic', ...riceTypes.nonAromatic },
  { value: 'aromatic', ...riceTypes.aromatic },
];
type Season = keyof typeof seasons;
type Estimate = HarvestEstimate & {
  province: Name;
  riceType: RiceType;
  season: Season;
};

const panelClass = 'min-w-0 rounded-[22px] bg-surface p-4 text-fg shadow-[var(--c-shadow)] sm:p-6';

// Fictional baselines and multipliers for demonstrating the form.
const demoRates = { nonAromatic: [2.7, 3.6], aromatic: [2.4, 3.2] };
const demoWaterFactors = { wet: { rain: 1, irrigation: 1.08 }, dry: { rain: 0.8, irrigation: 1.15 } };
const MIN_AREA = 0.01;
const MAX_AREA = 100_000;
const errorClass = 'mt-1.5 text-sm text-[var(--lvc-red)]';

export default function CropPredictionPage() {
  const { t } = useLanguage();
  const provinces = useProvinces();
  const [provinceCode, setProvinceCode] = useState('');
  const [riceType, setRiceType] = useState<RiceType | ''>('');
  const [areaText, setAreaText] = useState('');
  const [water, setWater] = useState<HarvestEstimate['water'] | ''>('');
  const [season, setSeason] = useState<Season>('wet');
  const [plantingDate, setPlantingDate] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const dateTrigger = useRef<HTMLButtonElement>(null);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const options = provinces.data?.data ?? [];
  const province = options.find(({ code }) => code === provinceCode);
  const area = Number(areaText);
  const validArea = Number.isFinite(area) && area >= MIN_AREA && area <= MAX_AREA;
  const areaError = showErrors && !validArea;
  const waterError = showErrors && !water;
  const provinceOptions = useMemo(() => provinces.data?.data.map(({ code, en, kh }) => ({
    value: code, en, kh,
  })) ?? [], [provinces.data]);

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!province || !riceType || !plantingDate || !validArea || !water) {
      setShowErrors(true);
      return;
    }

    setShowErrors(false);
    const [low, high] = demoRates[riceType];
    const factor = demoWaterFactors[season][water];
    setEstimate({
      province, riceType, season, plantingDate, water, area,
      lowYield: low * factor,
      highYield: high * factor,
    });
  }

  return (
    <>
      <PageHeader title={t.L('Crop yield', 'ទិន្នផលដំណាំ')}>
        {t.L('Estimate the rice harvest from your field', 'ប៉ាន់ស្មានទិន្នផលស្រូវពីដីដាំដុះរបស់អ្នក')}
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(280px,0.58fr)_minmax(0,1fr)] lg:gap-5">
        <form onSubmit={preview} noValidate className={`grid gap-4 ${panelClass}`}>
          <h2 className="text-lg font-semibold">{t.L('Your field', 'ដីដាំដុះរបស់អ្នក')}</h2>
          <SearchSelect
            label={t.L('Province', 'ខេត្ត')}
            searchLabel={t.L('Search provinces', 'ស្វែងរកខេត្ត')}
            options={provinceOptions}
            value={province?.code ?? ''}
            placeholder={options.length ? t.L('Choose a province', 'ជ្រើសរើសខេត្ត') :
              provinces.loading ? t.L('Loading provinces…', 'កំពុងផ្ទុកបញ្ជីខេត្ត…') :
                t.L('Province list unavailable', 'មិនអាចបង្ហាញបញ្ជីខេត្តបាន')}
            disabled={!options.length}
            error={showErrors && !province ? t.L('Choose a province.', 'សូមជ្រើសរើសខេត្ត។') : undefined}
            onChange={(code) => {
              setProvinceCode(code);
              setEstimate(null);
            }}
          />
          {provinces.error && <MissingNote
            text={t.L('Could not load the province list.', 'មិនអាចផ្ទុកបញ្ជីខេត្តបានទេ។')}
            action={t.L('Try again', 'ព្យាយាមម្ដងទៀត')}
            onRetry={provinces.retry}
          />}

          <SearchSelect
            label={t.L('Rice type', 'ប្រភេទស្រូវ')}
            options={riceOptions}
            value={riceType}
            placeholder={t.L('Choose a rice type', 'ជ្រើសរើសប្រភេទស្រូវ')}
            error={showErrors && !riceType ? t.L('Choose a rice type.', 'សូមជ្រើសរើសប្រភេទស្រូវ។') : undefined}
            onChange={(type) => {
              setRiceType(type);
              setEstimate(null);
            }}
          />

          <div className="grid gap-2">
            <p className="text-sm font-medium">{t.L('Growing season', 'រដូវដាំដុះ')}</p>
            <Segmented
              label={t.L('Growing season', 'រដូវដាំដុះ')}
              value={season}
              onChange={(value) => {
                setSeason(value);
                setEstimate(null);
              }}
              options={[
                { value: 'wet', label: t.pick(seasons.wet) },
                { value: 'dry', label: t.pick(seasons.dry) },
              ]}
            />
          </div>

          <PlantingCalendar
            value={plantingDate}
            requiredError={showErrors && !plantingDate}
            triggerRef={dateTrigger}
            onChange={(date) => {
              setPlantingDate(date);
              setEstimate(null);
            }}
          />

          <div>
            <label htmlFor="crop-farm-area" className="mb-2 block text-sm font-medium">
              {t.L('Farm area (hectares)', 'ទំហំដីដាំដុះ (ហិកតា)')}
            </label>
            <span className={`flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 ${areaError ? 'border-[var(--lvc-red)]' : 'border-hair'}`}>
              <input id="crop-farm-area" name="area" type="number" inputMode="decimal" min={MIN_AREA} max={MAX_AREA} step="any"
                placeholder={t.L('Enter farm area', 'បញ្ចូលទំហំដី')}
                value={areaText} onChange={(event) => {
                  setAreaText(event.currentTarget.value);
                  setEstimate(null);
                }}
                aria-invalid={areaError || undefined} aria-describedby={areaError ? 'crop-area-error' : undefined}
                className="min-h-11 min-w-0 flex-1 text-[15px] text-fg placeholder:text-fg2" required />
              <span aria-hidden="true" className="text-xs text-fg2">{t.L('hectares', 'ហិកតា')}</span>
            </span>
            {areaError && <p id="crop-area-error" role="alert" className={errorClass}>
              {areaText ? t.L('Enter an area from 0.01 to 100,000 hectares.', 'សូមបញ្ចូលទំហំដីពី ០.០១ ដល់ ១០០,០០០ ហិកតា។') :
                t.L('Enter the farm area in hectares.', 'សូមបញ្ចូលទំហំដីជាហិកតា។')}
            </p>}
          </div>

          <fieldset aria-describedby={waterError ? 'crop-water-error' : undefined}>
            <legend className="text-sm font-medium">{t.L('Water for the field', 'ទឹកសម្រាប់ដីដាំដុះ')}</legend>
            <div className="grid text-[15px]">
              <label className="flex min-h-10 items-center gap-2">
                <input type="radio" name="water" value="rain" checked={water === 'rain'} required
                  onChange={() => { setWater('rain'); setEstimate(null); }} className="size-4 accent-accent" />
                {t.L('Rain only', 'ទឹកភ្លៀងប៉ុណ្ណោះ')}
              </label>
              <label className="flex min-h-10 items-center gap-2">
                <input type="radio" name="water" value="irrigation" checked={water === 'irrigation'} required
                  onChange={() => { setWater('irrigation'); setEstimate(null); }} className="size-4 accent-accent" />
                {t.L('Rain and irrigation', 'ទឹកភ្លៀង និងទឹកស្រោចស្រព')}
              </label>
            </div>
            {waterError && <p id="crop-water-error" role="alert" className={errorClass}>
              {t.L('Choose a water source.', 'សូមជ្រើសរើសប្រភពទឹក។')}
            </p>}
          </fieldset>

          <button type="submit" disabled={!options.length}
            className="v2-press min-h-11 rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-50">
            {t.L('Estimate yield', 'ប៉ាន់ស្មានទិន្នផល')}
          </button>
        </form>

        <HarvestPreview className={panelClass} estimate={estimate}
          fieldName={estimate ? [t.pick(estimate.province), t.pick(riceTypes[estimate.riceType]), t.pick(seasons[estimate.season])].join(' · ') : ''} />
      </div>
    </>
  );
}
