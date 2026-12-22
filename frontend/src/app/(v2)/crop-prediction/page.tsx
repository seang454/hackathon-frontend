'use client';

import { useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { MissingNote } from '@/components/ui/SolidCard';
import { useProvinces } from '@/hooks/useWeatherData';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Name } from '@/types/api';
import { HarvestPreview, type HarvestEstimate } from './HarvestPreview';

const riceTypes = {
  nonAromatic: { en: 'Non-aromatic rice', kh: 'ស្រូវមិនក្រអូប' },
  aromatic: { en: 'Aromatic rice', kh: 'ស្រូវក្រអូប' },
} as const;

const seasons = {
  wet: { en: 'Wet season', kh: 'រដូវវស្សា' },
  dry: { en: 'Dry season', kh: 'រដូវប្រាំង' },
} as const;

type RiceType = keyof typeof riceTypes;
type Season = keyof typeof seasons;
type Estimate = HarvestEstimate & {
  province: Name;
  riceType: RiceType;
  season: Season;
};

const fieldClass = 'min-h-11 w-full min-w-0 rounded-xl border border-hair bg-surface px-3 py-2 text-[15px] text-fg';
const panelClass = 'min-w-0 rounded-[22px] bg-surface p-4 text-fg shadow-[var(--c-shadow)] sm:p-6';

// Fictional baselines and multipliers for demonstrating the form.
const demoRates = { nonAromatic: [2.7, 3.6], aromatic: [2.4, 3.2] };
const demoWaterFactors = { wet: { rain: 1, irrigation: 1.08 }, dry: { rain: 0.8, irrigation: 1.15 } };

export default function CropPredictionPage() {
  const { t } = useLanguage();
  const provinces = useProvinces();
  const [provinceCode, setProvinceCode] = useState('02');
  const [season, setSeason] = useState<Season>('wet');
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const options = provinces.data?.data ?? [];
  const province = options.find(({ code }) => code === provinceCode) ?? options[0];

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const riceType = form.get('riceType');
    const water = form.get('water');
    const plantingDate = form.get('plantingDate');
    const area = Number(form.get('area'));
    if (!province || (riceType !== 'nonAromatic' && riceType !== 'aromatic') ||
        (water !== 'rain' && water !== 'irrigation') || typeof plantingDate !== 'string' ||
        !plantingDate || !Number.isFinite(area) || area < 0.01 || area > 100_000) return;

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
        <form onSubmit={preview} onChange={() => setEstimate(null)} className={`grid gap-4 ${panelClass}`}>
          <h2 className="text-lg font-semibold">{t.L('Your field', 'ដីដាំដុះរបស់អ្នក')}</h2>
          <label className="grid gap-2 text-sm font-medium">
            {t.L('Province', 'ខេត្ត')}
            <select name="province" className={fieldClass} value={province?.code ?? ''}
              onChange={(event) => setProvinceCode(event.currentTarget.value)} disabled={!province} required>
              {!province && <option value="">
                {provinces.loading ? t.L('Loading provinces…', 'កំពុងផ្ទុកបញ្ជីខេត្ត…') : t.L('Province list unavailable', 'មិនអាចបង្ហាញបញ្ជីខេត្តបាន')}
              </option>}
              {options.map((item) => <option key={item.code} value={item.code}>{t.pick(item)}</option>)}
            </select>
          </label>
          {provinces.error && <MissingNote
            text={t.L('Could not load the province list.', 'មិនអាចផ្ទុកបញ្ជីខេត្តបានទេ។')}
            action={t.L('Try again', 'ព្យាយាមម្ដងទៀត')}
            onRetry={provinces.retry}
          />}

          <label className="grid gap-2 text-sm font-medium">
            {t.L('Rice type', 'ប្រភេទស្រូវ')}
            <select name="riceType" defaultValue="nonAromatic" className={fieldClass}>
              <option value="nonAromatic">{t.pick(riceTypes.nonAromatic)}</option>
              <option value="aromatic">{t.pick(riceTypes.aromatic)}</option>
            </select>
          </label>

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

          <label className="grid gap-2 text-sm font-medium">
            {t.L('Planting date', 'កាលបរិច្ឆេទដាំដុះ')}
            <input name="plantingDate" type="date" className={fieldClass} required />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            {t.L('Farm area (hectares)', 'ទំហំដីដាំដុះ (ហិកតា)')}
            <span className="flex min-h-11 items-center gap-2 rounded-xl border border-hair bg-surface px-3">
              <input name="area" type="number" inputMode="decimal" min="0.01" max="100000" step="any"
                defaultValue="2" className="min-h-11 min-w-0 flex-1 text-[15px] text-fg" required />
              <span aria-hidden="true" className="text-xs text-fg2">{t.L('hectares', 'ហិកតា')}</span>
            </span>
          </label>

          <fieldset>
            <legend className="text-sm font-medium">{t.L('Water for the field', 'ទឹកសម្រាប់ដីដាំដុះ')}</legend>
            <div className="grid text-[15px]">
              <label className="flex min-h-10 items-center gap-2">
                <input type="radio" name="water" value="rain" defaultChecked className="size-4 accent-accent" />
                {t.L('Rain only', 'ទឹកភ្លៀងប៉ុណ្ណោះ')}
              </label>
              <label className="flex min-h-10 items-center gap-2">
                <input type="radio" name="water" value="irrigation" className="size-4 accent-accent" />
                {t.L('Rain and irrigation', 'ទឹកភ្លៀង និងទឹកស្រោចស្រព')}
              </label>
            </div>
          </fieldset>

          <button type="submit" disabled={!province}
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
