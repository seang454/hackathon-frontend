'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { MissingNote } from '@/components/ui/SolidCard';
import { useProvinces } from '@/hooks/useWeatherData';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
import { streamAiAsk } from '@/lib/api/aiStream';
import { useAppState } from '@/providers/AppStateProvider';
import { useLanguage } from '@/providers/LanguageProvider';
import { HarvestPreview, type CropAdvisory, type CropProfile, type LiveHarvestReport } from './HarvestPreview';
import { PlantingCalendar } from './PlantingCalendar';

const panelClass = 'glass-card min-w-0 rounded-[24px] p-4 text-fg sm:p-6';
const MIN_AREA = 0.01;
const MAX_AREA = 100_000;
const errorClass = 'mt-1.5 text-sm text-[var(--lvc-red)]';

export default function CropPredictionPage() {
  const { t, lang } = useLanguage();
  const { session } = useAppState();
  const provinces = useProvinces();
  const crops = useResource('agriculture:crops', () => getJson<CropProfile[]>('/agriculture/crops'));

  const [provinceCode, setProvinceCode] = useState('');
  const [cropCode, setCropCode] = useState('');
  const [customCropName, setCustomCropName] = useState('');
  const [areaText, setAreaText] = useState('');
  const [water, setWater] = useState<LiveHarvestReport['water'] | ''>('');
  const [plantingDate, setPlantingDate] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const dateTrigger = useRef<HTMLButtonElement>(null);

  const [report, setReport] = useState<LiveHarvestReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaReached, setQuotaReached] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const rawProvinces = provinces.data?.data ?? [];
  const province = rawProvinces.find(({ code }) => code === provinceCode);
  const provinceOptions = useMemo(
    () => provinces.data?.data.map(({ code, en, kh }) => ({ value: code, en, kh })) ?? [],
    [provinces.data],
  );

  const cropList = useMemo(() => crops.data ?? [], [crops.data]);
  const isCustomCrop = cropCode === 'CUSTOM';
  const cleanCustomCrop = customCropName.trim();
  const selectedCrop: CropProfile | undefined = isCustomCrop
    ? cleanCustomCrop
      ? {
          code: 'CUSTOM',
          nameEn: cleanCustomCrop,
          nameKh: cleanCustomCrop,
          minTempC: 20,
          maxTempC: 35,
          maxSprayWindKph: 15,
          dailyWaterNeedMm: 4.5,
          minSoilMoisture: 0.22,
          descriptionEn: `Custom crop: ${cleanCustomCrop}`,
          descriptionKh: `ដំណាំផ្ទាល់ខ្លួន៖ ${cleanCustomCrop}`,
        }
      : undefined
    : cropList.find(({ code }) => code === cropCode);

  const cropOptions = useMemo(
    () => [
      ...cropList.map(({ code, nameEn, nameKh }) => ({ value: code, en: nameEn, kh: nameKh })),
      { value: 'CUSTOM', en: 'Other crop (type your own)', kh: 'ដំណាំផ្សេងទៀត (បញ្ចូលឈ្មោះ)' },
    ],
    [cropList],
  );

  const area = Number(areaText);
  const validArea = Number.isFinite(area) && area >= MIN_AREA && area <= MAX_AREA;
  const areaError = showErrors && !validArea;
  const waterError = showErrors && !water;

  /** Step 1: Load live Open-Data agricultural telemetry only (0 AI quota used). */
  async function runEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!province || !selectedCrop || !plantingDate || !validArea || !water) {
      setShowErrors(true);
      return;
    }

    setShowErrors(false);
    abortRef.current?.abort();
    setAiLoading(false);
    setLoading(true);
    setError(null);
    setQuotaReached(false);

    setReport({
      province,
      crop: selectedCrop,
      plantingDate,
      water,
      area,
      advisory: null,
      aiText: '',
      sources: [],
      streaming: false,
    });

    try {
      const advisoryCropCode = selectedCrop.code === 'CUSTOM' ? (cropList[0]?.code ?? 'RICE_WET') : selectedCrop.code;
      const advisory = await getJson<CropAdvisory>(
        `/agriculture/advisory?code=${encodeURIComponent(province.code)}&crop=${encodeURIComponent(advisoryCropCode)}`,
      );
      setReport((prev) => (prev ? { ...prev, advisory } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  /** Step 2: On-demand AI generation — counts toward the user's normal daily AI quota. */
  async function runAiGenerate() {
    if (!report || aiLoading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAiLoading(true);
    setError(null);
    setQuotaReached(false);
    setReport((prev) => (prev ? { ...prev, aiText: '', sources: [], streaming: true } : prev));

    const waterLabelEn = report.water === 'irrigation' ? 'rain and irrigation' : 'rain-fed only';
    const waterLabelKh = report.water === 'irrigation' ? 'ទឹកភ្លៀង និងទឹកស្រោចស្រព' : 'ទឹកភ្លៀងប៉ុណ្ណោះ';
    const prompt =
      lang === 'kh'
        ? `សូមប៉ាន់ស្មានទិន្នផលដំណាំ ${report.crop.nameKh} នៅខេត្ត${report.province.kh} លើផ្ទៃដី ${report.area} ហិកតា ដាំនៅថ្ងៃ ${report.plantingDate} ប្រើប្រភពទឹក ${waterLabelKh}។ សូមប្រាប់ជួរទិន្នផលសរុប (តោន) និងក្នុងមួយហិកតា ព្រមទាំងហានិភ័យអាកាសធាតុសំខាន់ៗ។`
        : `Estimate the harvest yield for ${report.crop.nameEn} in ${report.province.en} province on ${report.area} hectares planted on ${report.plantingDate} using ${waterLabelEn}. Provide expected yield range (tonnes/ha and total tonnes), key weather risks, and practical field actions.`;

    try {
      await streamAiAsk({
        code: report.province.code,
        crop: report.crop.code === 'CUSTOM' ? undefined : report.crop.code,
        question: prompt,
        token: session?.token,
        signal: controller.signal,
        onMeta: (meta) => {
          if (!controller.signal.aborted && meta.sources?.length) {
            setReport((prev) => (prev ? { ...prev, sources: meta.sources ?? [] } : prev));
          }
        },
        onChunk: (chunk) => {
          if (!controller.signal.aborted) {
            setReport((prev) => (prev ? { ...prev, aiText: prev.aiText + chunk } : prev));
          }
        },
        onDone: (meta) => {
          if (!controller.signal.aborted) {
            setReport((prev) =>
              prev ? { ...prev, sources: meta.sources ?? prev.sources, streaming: false } : prev,
            );
          }
        },
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : 'Request failed';
        if (/429|limit|quota|upgrade/i.test(msg)) {
          setQuotaReached(true);
        } else {
          setError(msg);
        }
        setReport((prev) => (prev ? { ...prev, streaming: false } : prev));
      }
    } finally {
      if (!controller.signal.aborted) {
        setAiLoading(false);
        setReport((prev) => (prev ? { ...prev, streaming: false } : prev));
      }
    }
  }

  return (
    <>
      <PageHeader title={t.L('Crop yield', 'ទិន្នផលដំណាំ')}>
        {t.L(
          'Live weather advisory and AI harvest estimate from your field',
          'ដំបូន្មានអាកាសធាតុផ្ទាល់ និងការប៉ាន់ស្មានទិន្នផលដោយ AI សម្រាប់ដីដាំដុះរបស់អ្នក',
        )}
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(280px,0.58fr)_minmax(0,1fr)] lg:gap-5">
        <form onSubmit={runEstimate} noValidate className={`grid gap-4 ${panelClass}`}>
          <h2 className="text-lg font-semibold">{t.L('Your field', 'ដីដាំដុះរបស់អ្នក')}</h2>

          <SearchSelect
            label={t.L('Province', 'ខេត្ត')}
            searchLabel={t.L('Search provinces', 'ស្វែងរកខេត្ត')}
            options={provinceOptions}
            value={province?.code ?? ''}
            placeholder={
              rawProvinces.length
                ? t.L('Choose a province', 'ជ្រើសរើសខេត្ត')
                : provinces.loading
                  ? t.L('Loading provinces…', 'កំពុងផ្ទុកបញ្ជីខេត្ត…')
                  : t.L('Province list unavailable', 'មិនអាចបង្ហាញបញ្ជីខេត្តបាន')
            }
            disabled={!rawProvinces.length}
            error={showErrors && !province ? t.L('Choose a province.', 'សូមជ្រើសរើសខេត្ត។') : undefined}
            onChange={(code) => setProvinceCode(code)}
          />
          {provinces.error && (
            <MissingNote
              text={t.L('Could not load the province list.', 'មិនអាចផ្ទុកបញ្ជីខេត្តបានទេ។')}
              action={t.L('Try again', 'ព្យាយាមម្ដងទៀត')}
              onRetry={provinces.retry}
            />
          )}

          <SearchSelect
            label={t.L('Crop', 'ដំណាំ')}
            options={cropOptions}
            value={isCustomCrop ? 'CUSTOM' : (selectedCrop?.code ?? '')}
            placeholder={
              cropList.length
                ? t.L('Choose a crop', 'ជ្រើសរើសដំណាំ')
                : crops.loading
                  ? t.L('Loading crops…', 'កំពុងផ្ទុកបញ្ជីដំណាំ…')
                  : t.L('Crop list unavailable', 'មិនអាចបង្ហាញបញ្ជីដំណាំបាន')
            }
            disabled={!cropList.length}
            error={showErrors && !isCustomCrop && !selectedCrop ? t.L('Choose a crop.', 'សូមជ្រើសរើសដំណាំ។') : undefined}
            onChange={(code) => setCropCode(code)}
          />
          {isCustomCrop && (
            <div>
              <label htmlFor="custom-crop-name" className="mb-2 block text-sm font-medium">
                {t.L('Enter crop name', 'បញ្ចូលឈ្មោះដំណាំ')}
              </label>
              <input
                id="custom-crop-name"
                type="text"
                maxLength={80}
                value={customCropName}
                onChange={(e) => setCustomCropName(e.currentTarget.value)}
                placeholder={t.L('e.g. Durian, Cashew, Mango, Banana', 'ឧ. ទុរេន, ស្វាយចន្ទី, ស្វាយ, ចេក')}
                className={`min-h-11 w-full rounded-xl border bg-surface px-3.5 text-[15px] text-fg placeholder:text-fg2 ${
                  showErrors && !cleanCustomCrop ? 'border-[var(--lvc-red)]' : 'border-hair'
                }`}
                required
              />
              {showErrors && !cleanCustomCrop && (
                <p role="alert" className={errorClass}>
                  {t.L('Please enter your crop name.', 'សូមបញ្ចូលឈ្មោះដំណាំរបស់អ្នក។')}
                </p>
              )}
            </div>
          )}
          {crops.error && (
            <MissingNote
              text={t.L('Could not load the crop profiles from the backend.', 'មិនអាចផ្ទុកបញ្ជីដំណាំពីម៉ាស៊ីនមេបានទេ។')}
              action={t.L('Try again', 'ព្យាយាមម្ដងទៀត')}
              onRetry={crops.retry}
            />
          )}

          <PlantingCalendar
            value={plantingDate}
            requiredError={showErrors && !plantingDate}
            triggerRef={dateTrigger}
            onChange={(date) => setPlantingDate(date)}
          />

          <div>
            <label htmlFor="crop-farm-area" className="mb-2 block text-sm font-medium">
              {t.L('Farm area (hectares)', 'ទំហំដីដាំដុះ (ហិកតា)')}
            </label>
            <span
              className={`flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 ${
                areaError ? 'border-[var(--lvc-red)]' : 'border-hair'
              }`}
            >
              <input
                id="crop-farm-area"
                name="area"
                type="number"
                inputMode="decimal"
                min={MIN_AREA}
                max={MAX_AREA}
                step="any"
                placeholder={t.L('Enter farm area', 'បញ្ចូលទំហំដី')}
                value={areaText}
                onChange={(event) => setAreaText(event.currentTarget.value)}
                aria-invalid={areaError || undefined}
                aria-describedby={areaError ? 'crop-area-error' : undefined}
                className="min-h-11 min-w-0 flex-1 text-[15px] text-fg placeholder:text-fg2"
                required
              />
              <span aria-hidden="true" className="text-xs text-fg2">
                {t.L('hectares', 'ហិកតា')}
              </span>
            </span>
            {areaError && (
              <p id="crop-area-error" role="alert" className={errorClass}>
                {areaText
                  ? t.L('Enter an area from 0.01 to 100,000 hectares.', 'សូមបញ្ចូលទំហំដីពី ០.០១ ដល់ ១០០,០០០ ហិកតា។')
                  : t.L('Enter the farm area in hectares.', 'សូមបញ្ចូលទំហំដីជាហិកតា។')}
              </p>
            )}
          </div>

          <fieldset aria-describedby={waterError ? 'crop-water-error' : undefined}>
            <legend className="text-sm font-medium">{t.L('Water for the field', 'ទឹកសម្រាប់ដីដាំដុះ')}</legend>
            <div className="grid text-[15px]">
              <label className="flex min-h-10 items-center gap-2">
                <input
                  type="radio"
                  name="water"
                  value="rain"
                  checked={water === 'rain'}
                  onChange={() => setWater('rain')}
                  className="size-4 accent-accent"
                />
                {t.L('Rain only', 'ទឹកភ្លៀងប៉ុណ្ណោះ')}
              </label>
              <label className="flex min-h-10 items-center gap-2">
                <input
                  type="radio"
                  name="water"
                  value="irrigation"
                  checked={water === 'irrigation'}
                  onChange={() => setWater('irrigation')}
                  className="size-4 accent-accent"
                />
                {t.L('Rain and irrigation', 'ទឹកភ្លៀង និងទឹកស្រោចស្រព')}
              </label>
            </div>
            {waterError && (
              <p id="crop-water-error" role="alert" className={errorClass}>
                {t.L('Choose a water source.', 'សូមជ្រើសរើសប្រភពទឹក។')}
              </p>
            )}
          </fieldset>

          <button
            type="submit"
            disabled={!rawProvinces.length || !cropList.length || loading}
            className="v2-press min-h-11 rounded-xl bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-50"
          >
            {loading ? t.L('Loading field data…', 'កំពុងផ្ទុកទិន្នន័យដីដាំដុះ…') : t.L('Check field data', 'ពិនិត្យទិន្នន័យដីដាំដុះ')}
          </button>
        </form>

        <HarvestPreview
          className={panelClass}
          report={report}
          error={error}
          aiLoading={aiLoading}
          quotaReached={quotaReached}
          onAskAi={() => void runAiGenerate()}
          fieldName={
            report
              ? [
                  t.pick(report.province),
                  lang === 'kh' ? report.crop.nameKh : report.crop.nameEn,
                  `${t.num(report.area, report.area < 1 ? 2 : 1)} ${t.L('ha', 'ហិកតា')}`,
                ].join(' · ')
              : ''
          }
        />
      </div>
    </>
  );
}
