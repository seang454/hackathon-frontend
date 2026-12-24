'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { PageHeader } from '@/components/layout/PageHeader';
import { IconPin, IconSprout } from '@/components/ui/Icons';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { Sheet } from '@/components/ui/Sheet';
import { MissingNote } from '@/components/ui/SolidCard';
import { useCommunesOf, useDistricts, useProvinces, useVillagesOf, type VillageItem } from '@/hooks/useWeatherData';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
import { streamAiAsk } from '@/lib/api/aiStream';
import { useAppState } from '@/providers/AppStateProvider';
import { useLanguage } from '@/providers/LanguageProvider';
import { HarvestPreview, type CropAdvisory, type CropProfile, type LiveHarvestReport } from './HarvestPreview';
import { PlantingCalendar } from './PlantingCalendar';
import type { FarmCommunePin, FarmVillagePin } from './FarmLocationMap';

const FarmLocationMap = dynamic(() => import('./FarmLocationMap'), { ssr: false });

const panelClass = 'glass-card min-w-0 rounded-3xl p-5 text-fg';
const MIN_AREA = 0.01;
const MAX_AREA = 100_000;
const errorClass = 'mt-1.5 text-sm text-[var(--lvc-red)]';

export default function CropPredictionPage() {
  const { t, lang } = useLanguage();
  const { session } = useAppState();
  const provinces = useProvinces();
  const crops = useResource('agriculture:crops', () => getJson<CropProfile[]>('/agriculture/crops'));

  // 4-level map location state (Province -> District -> Commune -> Village)
  const [provinceCode, setProvinceCode] = useState<string>('');
  const [districtCode, setDistrictCode] = useState<string | null>(null);
  const [selectedCommune, setSelectedCommune] = useState<FarmCommunePin | null>(null);
  const [selectedVillage, setSelectedVillage] = useState<VillageItem | null>(null);

  const districtsRes = useDistricts(provinceCode || null);
  const communesRes = useCommunesOf(districtCode);
  const villagesRes = useVillagesOf(selectedCommune?.code ?? null);

  // Popup form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [cropCode, setCropCode] = useState('');
  const [customCropName, setCustomCropName] = useState('');
  const [areaText, setAreaText] = useState('');
  const [water, setWater] = useState<LiveHarvestReport['water'] | ''>('');
  const [plantingDate, setPlantingDate] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const dateTrigger = useRef<HTMLButtonElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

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

  const districtList = districtsRes.data?.data ?? [];
  const selectedDistrictObj = districtList.find((d) => d.code === districtCode) ?? null;
  const communePins = useMemo<FarmCommunePin[]>(
    () =>
      (communesRes.data?.data ?? [])
        .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon))
        .map((c) => ({ code: c.code, en: c.en, kh: c.kh, lat: c.lat, lon: c.lon })),
    [communesRes.data],
  );
  const villageList = villagesRes.data ?? [];

  const activeVillagePin = useMemo<FarmVillagePin | null>(() => {
    if (!selectedVillage) return null;
    const lat =
      selectedVillage.lat !== null && Number.isFinite(selectedVillage.lat)
        ? selectedVillage.lat
        : selectedCommune?.lat;
    const lng =
      selectedVillage.lng !== null && Number.isFinite(selectedVillage.lng)
        ? selectedVillage.lng
        : selectedCommune?.lon;
    if (lat === undefined || lng === undefined) return null;
    return {
      code: selectedVillage.code,
      nameEn: selectedVillage.nameEn,
      nameKh: selectedVillage.nameKh,
      lat,
      lng,
    };
  }, [selectedVillage, selectedCommune]);

  const selectProvince = (code: string) => {
    setProvinceCode(code);
    setDistrictCode(null);
    setSelectedCommune(null);
    setSelectedVillage(null);
  };
  const selectDistrict = (code: string) => {
    setDistrictCode(code);
    setSelectedCommune(null);
    setSelectedVillage(null);
  };
  const selectCommune = (c: FarmCommunePin) => {
    setSelectedCommune(c);
    setSelectedVillage(null);
  };
  const stepBack = () => {
    if (selectedVillage) setSelectedVillage(null);
    else if (selectedCommune) setSelectedCommune(null);
    else if (districtCode) setDistrictCode(null);
    else if (provinceCode) setProvinceCode('');
  };

  // Exact location label & code used for telemetry + AI prompt
  const exactLocationLabel = useMemo(() => {
    const parts: string[] = [];
    if (selectedVillage) parts.push(lang === 'kh' ? selectedVillage.nameKh : selectedVillage.nameEn);
    if (selectedCommune) parts.push(lang === 'kh' ? selectedCommune.kh : selectedCommune.en);
    if (selectedDistrictObj) parts.push(t.pick(selectedDistrictObj));
    if (province) parts.push(t.pick(province));
    return parts.join(', ');
  }, [selectedVillage, selectedCommune, selectedDistrictObj, province, lang, t]);

  const activeLocationCode = selectedCommune?.code ?? districtCode ?? province?.code ?? '';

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

  /** Step 1: Load live Open-Data agricultural telemetry for the exact pinned location (0 AI quota used). */
  async function runEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!province || !selectedCrop || !plantingDate || !validArea || !water) {
      setShowErrors(true);
      return;
    }

    setShowErrors(false);
    setFormOpen(false);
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

    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);

    try {
      const advisoryCropCode = selectedCrop.code === 'CUSTOM' ? (cropList[0]?.code ?? 'RICE_WET') : selectedCrop.code;
      const locCode = activeLocationCode || province.code;
      const advisory = await getJson<CropAdvisory>(
        `/agriculture/advisory?code=${encodeURIComponent(locCode)}&crop=${encodeURIComponent(advisoryCropCode)}`,
      );
      setReport((prev) => (prev ? { ...prev, advisory } : prev));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/503|unavailable/i.test(msg)) {
        setError(
          t.L(
            'Live weather data is updating — please try again in a moment.',
            'ទិន្នន័យអាកាសធាតុផ្ទាល់កំពុងធ្វើបច្ចុប្បន្នភាព — សូមសាកម្ដងទៀតក្នុងពេលបន្តិច។',
          ),
        );
      } else {
        setError(
          msg ||
            t.L(
              "Couldn't load live field data right now — please try again.",
              'មិនអាចទាញយកទិន្នន័យដីដាំដុះបានទេ — សូមសាកម្ដងទៀត។',
            ),
        );
      }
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
    const locName = exactLocationLabel || t.pick(report.province);
    const locCode = activeLocationCode || report.province.code;
    const prompt =
      lang === 'kh'
        ? `សូមវិភាគ និងប៉ាន់ស្មានទិន្នផលសម្រាប់ប្រភេទដំណាំឈ្មោះ «${report.crop.nameKh}» (នេះគឺជាឈ្មោះដំណាំពិតប្រាកដដែលកសិករបានបញ្ចូល សូមយល់តាមបរិបទកសិកម្មកម្ពុជា ឧ. «មាន» ឬ «មៀន» គឺដំណាំផ្លែមៀន/Longan ហើយសូមវិភាគផ្ទាល់ដោយមិនបាច់សួរបញ្ជាក់ឈ្មោះដំណាំវិញទេ) នៅទីតាំង ${locName} លើផ្ទៃដី ${report.area} ហិកតា ដាំនៅថ្ងៃ ${report.plantingDate} ប្រើប្រភពទឹក ${waterLabelKh}។ សូមឆ្លើយច្បាស់ៗជា ៣ ចំណុច៖ ១) តើទីតាំងនេះអាចដាំដំណាំ «${report.crop.nameKh}» បានឬទេ (សមស្រប / ត្រូវប្រុងប្រយ័ត្ន / មិនសមស្រប) និងមូលហេតុតាមអាកាសធាតុ និងដីផ្ទាល់ ២) ជួរទិន្នផលប៉ាន់ស្មាន (តោន/ហិកតា និងសរុប) ៣) បើមិនសមស្រប ឬមានហានិភ័យ សូមណែនាំដំណាំជំនួស ៣-៤ មុខដែលសមស្របបំផុតសម្រាប់ទីតាំងនេះ។`
        : `Analyze and estimate harvest yield for the crop named "${report.crop.nameEn}" (exact crop specified by the farmer in Cambodia — do not ask for crop confirmation) at ${locName} on ${report.area} hectares planted on ${report.plantingDate} using ${waterLabelEn}. Structure your answer clearly in 3 parts: 1) Location Suitability Verdict (Suitable / Caution / Not Recommended to plant here) and why based on live soil, rainfall, temperature, and Cambodia agro-ecology; 2) Expected yield range (tonnes/ha and total tonnes) & key risks; 3) Best 3–4 alternative crops recommended for this exact location if this crop is risky or unsuitable.`;

    try {
      await streamAiAsk({
        code: locCode,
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
        const msg = err instanceof Error ? err.message : '';
        if (/429|limit|quota|upgrade/i.test(msg)) {
          setQuotaReached(true);
        } else if (/503|unavailable/i.test(msg)) {
          setError(
            t.L(
              'AI is busy right now — please wait a moment and click again.',
              'ប្រព័ន្ធ AI កំពុងមមាញឹកបន្តិច — សូមរង់ចាំមួយភ្លែត រួចចុចសាកម្ដងទៀត។',
            ),
          );
        } else {
          setError(
            msg ||
              t.L(
                "Couldn't generate AI prediction right now — please try again.",
                'មិនអាចបង្កើតការប៉ាន់ស្មានដោយ AI បានទេ — សូមសាកម្ដងទៀត។',
              ),
          );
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
          'Pinpoint your exact farm from Province to Village on the map, then run live yield analysis',
          'ជ្រើសរើសទីតាំងដីដាំដុះពីខេត្តដល់ភូមិលើផែនទី រួចវិភាគទិន្នផលដំណាំផ្ទាល់',
        )}
      </PageHeader>

      {/* Interactive Farm Location Picker Map (Province -> District -> Commune -> Village) */}
      <section className={`mb-5 ${panelClass}`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[17px] font-medium">
              {t.L('1. Select your exact farm location', '១. ជ្រើសរើសទីតាំងដីដាំដុះជាក់លាក់')}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 truncate text-[13.5px] text-fg2">
              <IconPin size={14} className="shrink-0 text-fg2" />
              <span className="truncate">
                {exactLocationLabel || t.L('Click any province on the map or drill down on the right', 'ចុចលើខេត្តលើផែនទី ឬជ្រើសរើសតាមថ្នាក់នៅខាងស្តាំ')}
              </span>
              {activeVillagePin && (
                <span className="ml-1 shrink-0 font-mono text-[12px] text-accent tabular-nums">
                  ({activeVillagePin.lat.toFixed(4)}°N, {activeVillagePin.lng.toFixed(4)}°E)
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="v2-press inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent"
          >
            <IconSprout size={16} />
            {t.L('Make crop prediction', 'បង្កើតការព្យាករណ៍ដំណាំ')}
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(270px,0.75fr)]">
          <FarmLocationMap
            lang={lang}
            focusProvince={provinceCode || null}
            communePins={communePins}
            focusCommune={selectedCommune}
            focusVillage={activeVillagePin}
            onSelectProvince={selectProvince}
            onSelectCommune={selectCommune}
          />

          {/* 4-Level Province -> District -> Commune -> Village Drill-Down Panel */}
          <div className="flex h-[360px] flex-col overflow-hidden rounded-2xl border border-hair bg-well/65 sm:h-[430px]">
            <div className="flex items-center justify-between gap-2 border-b border-hair px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-accent">
                  {!provinceCode
                    ? t.L('Step 1 · 25 provinces', 'ថ្នាក់ទី ១ · ខេត្តទាំង ២៥')
                    : !districtCode
                      ? t.L('Step 2 · Districts', 'ថ្នាក់ទី ២ · ស្រុក / ខណ្ឌ')
                      : !selectedCommune
                        ? t.L('Step 3 · Communes', 'ថ្នាក់ទី ៣ · ឃុំ / សង្កាត់')
                        : t.L('Step 4 · Villages', 'ថ្នាក់ទី ៤ · ភូមិ')}
                </p>
                <p className="truncate text-[14.5px] font-medium text-fg">
                  {selectedCommune
                    ? lang === 'kh' ? selectedCommune.kh : selectedCommune.en
                    : selectedDistrictObj
                      ? t.pick(selectedDistrictObj)
                      : province
                        ? t.pick(province)
                        : t.L('Cambodia', 'កម្ពុជា')}
                </p>
              </div>
              {provinceCode && (
                <button
                  type="button"
                  onClick={stepBack}
                  className="v2-press rounded-full bg-surface px-3 py-1 text-[12.5px] font-medium text-fg shadow-xs hover:bg-fg/10"
                >
                  ← {t.L('Back', 'ថយ')}
                </button>
              )}
            </div>

            {/* Scrollable drill-down list */}
            <div className="flex-1 overflow-y-auto p-2.5">
              {!provinceCode ? (
                <ul className="space-y-1">
                  {rawProvinces.length ? (
                    rawProvinces.map((p) => (
                      <li key={p.code}>
                        <button
                          type="button"
                          onClick={() => selectProvince(p.code)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-fg transition hover:bg-surface"
                        >
                          <span className="truncate">{t.pick(p)}</span>
                          <span className="text-fg2">›</span>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="px-2 py-4 text-center text-[13px] text-fg2">
                      {t.L('Loading provinces…', 'កំពុងផ្ទុកបញ្ជីខេត្ត…')}
                    </li>
                  )}
                </ul>
              ) : !districtCode ? (
                <ul className="space-y-1">
                  {districtList.length ? (
                    districtList.map((d) => (
                      <li key={d.code}>
                        <button
                          type="button"
                          onClick={() => selectDistrict(d.code)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-fg transition hover:bg-surface"
                        >
                          <span className="truncate">{t.pick(d)}</span>
                          <span className="text-fg2">›</span>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="px-2 py-4 text-center text-[13px] text-fg2">
                      {t.L('Loading districts…', 'កំពុងផ្ទុកស្រុក/ខណ្ឌ…')}
                    </li>
                  )}
                </ul>
              ) : !selectedCommune ? (
                <ul className="space-y-1">
                  {communePins.length ? (
                    communePins.map((c) => (
                      <li key={c.code}>
                        <button
                          type="button"
                          onClick={() => selectCommune(c)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-fg transition hover:bg-surface"
                        >
                          <span className="truncate">{lang === 'kh' ? c.kh : c.en}</span>
                          <span className="text-fg2">›</span>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="px-2 py-4 text-center text-[13px] text-fg2">
                      {t.L('Loading communes…', 'កំពុងផ្ទុកឃុំ/សង្កាត់…')}
                    </li>
                  )}
                </ul>
              ) : (
                <div className="space-y-2.5 p-1">
                  <p className="text-[12px] font-semibold text-fg2">
                    {t.L(`Villages (${villageList.length}) · Click to pin exact farm`, `ភូមិទាំងអស់ (${t.digits(villageList.length)}) · ចុចដើម្បីកំណត់ទីតាំង`)}
                  </p>
                  {villageList.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {villageList.map((v) => {
                        const active = selectedVillage?.code === v.code;
                        return (
                          <button
                            key={v.code}
                            type="button"
                            onClick={() => setSelectedVillage(active ? null : v)}
                            className={`cursor-pointer rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                              active
                                ? 'border-accent bg-accent text-on-accent shadow-xs'
                                : 'border-hair bg-surface text-fg hover:border-accent/50'
                            }`}
                          >
                            {lang === 'kh' ? v.nameKh : v.nameEn}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[12.5px] text-fg2">{t.L('Loading villages…', 'កំពុងផ្ទុកបញ្ជីភូមិ…')}</p>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-hair bg-surface/60 p-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="v2-press min-h-10 w-full rounded-full bg-accent px-4 text-[13.5px] font-medium text-on-accent"
              >
                {t.L('Predict Crop for This Location →', 'ព្យាករណ៍ដំណាំសម្រាប់ទីតាំងនេះ →')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Live Field Analysis & Harvest Estimate */}
      <div ref={resultsRef}>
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
                  exactLocationLabel || t.pick(report.province),
                  lang === 'kh' ? report.crop.nameKh : report.crop.nameEn,
                  `${t.num(report.area, report.area < 1 ? 2 : 1)} ${t.L('ha', 'ហិកតា')}`,
                ].join(' · ')
              : ''
          }
        />
      </div>

      {/* Popup Modal Form for Farm & Crop Details */}
      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={t.L('Your field · Crop Prediction', 'ដីដាំដុះរបស់អ្នក · ព្យាករណ៍ដំណាំ')}
      >
        <form onSubmit={runEstimate} noValidate className="grid gap-4">
          {exactLocationLabel ? (
            <div className="rounded-2xl border border-hair bg-well/70 px-3.5 py-2.5 text-[13px]">
              <span className="block text-[12px] font-medium text-fg2">
                {t.L('Selected farm location', 'ទីតាំងដីដាំដុះដែលបានជ្រើស')}
              </span>
              <strong className="mt-0.5 flex items-center gap-1.5 text-[14px] font-medium text-fg">
                <IconPin size={14} className="shrink-0 text-fg2" />
                <span>{exactLocationLabel}</span>
              </strong>
            </div>
          ) : (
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
              onChange={selectProvince}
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
            className="v2-press min-h-11 rounded-full bg-accent px-5 py-2 font-medium text-on-accent disabled:opacity-50"
          >
            {loading
              ? t.L('Loading field data…', 'កំពុងផ្ទុកទិន្នន័យដីដាំដុះ…')
              : t.L('Analyze & Predict Yield', 'វិភាគ និងព្យាករណ៍ទិន្នផល')}
          </button>
        </form>
      </Sheet>
    </>
  );
}
