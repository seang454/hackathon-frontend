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
import { saveField, SaveFieldError, savedFields, type SavedField } from '@/lib/api/favorites';
import { KNOWN_CROPS } from '@/lib/domain/cropHarvest';
import { fieldQuestion } from '@/lib/domain/fieldMessage';
import { useAppState } from '@/providers/AppStateProvider';
import { useLanguage } from '@/providers/LanguageProvider';
import { HarvestPreview, type CropAdvisory, type CropProfile, type LiveHarvestReport } from './HarvestPreview';
import type { SaveState } from './FieldActions';
import type { AiDraft } from './FieldAi';
import { EMPTY_INCOME, type IncomeDraft } from './IncomeCalculator';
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
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<AiDraft>({ question: '', photo: null });
  const [incomeDraft, setIncomeDraft] = useState<IncomeDraft>(EMPTY_INCOME);
  const [save, setSave] = useState<SaveState>('idle');
  const abortRef = useRef<AbortController | null>(null);
  const checkRef = useRef(0);

  const token = session?.token;
  const saved = useResource(session ? `crop-saved:${session.userId}` : null, () => savedFields(token!));
  const savedList = session && saved.fresh ? saved.data! : [];
  /** A saved commune is picked once the list of its district has arrived. */
  const [pendingCommune, setPendingCommune] = useState<string | null>(null);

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

  useEffect(() => {
    if (!pendingCommune || !communesRes.fresh) return;
    setSelectedCommune(communePins.find((c) => c.code === pendingCommune) ?? null);
    setPendingCommune(null);
  }, [pendingCommune, communesRes.fresh, communePins]);

  const selectProvince = (code: string) => {
    setPendingCommune(null);
    setProvinceCode(code);
    setDistrictCode(null);
    setSelectedCommune(null);
    setSelectedVillage(null);
  };
  const selectDistrict = (code: string) => {
    setPendingCommune(null);
    setDistrictCode(code);
    setSelectedCommune(null);
    setSelectedVillage(null);
  };
  const selectCommune = (c: FarmCommunePin) => {
    setSelectedCommune(c);
    setSelectedVillage(null);
  };
  /** Fills in the place and crop. Date, size and water are not saved, so the form asks for them. */
  const openSaved = (field: SavedField) => {
    const code = field.locationCode;
    selectProvince(code.slice(0, 2));
    if (code.length >= 4) setDistrictCode(code.slice(0, 4));
    if (code.length >= 6) setPendingCommune(code.slice(0, 6));
    if (cropList.some((c) => c.code === field.cropCode)) setCropCode(field.cropCode!);
    setFormOpen(true);
  };
  const stepBack = () => {
    if (selectedVillage) setSelectedVillage(null);
    else if (selectedCommune) setSelectedCommune(null);
    else if (districtCode) setDistrictCode(null);
    else if (provinceCode) setProvinceCode('');
  };

  // Exact location label & code used for telemetry + AI prompt
  const exactPlace = useMemo(() => {
    const parts = [
      selectedVillage && { en: selectedVillage.nameEn, kh: selectedVillage.nameKh },
      selectedCommune,
      selectedDistrictObj,
      province,
    ].filter((p) => !!p);
    return { en: parts.map((p) => p.en).join(', '), kh: parts.map((p) => p.kh).join(', ') };
  }, [selectedVillage, selectedCommune, selectedDistrictObj, province]);
  const exactLocationLabel = t.pick(exactPlace);

  const activeLocationCode = selectedCommune?.code ?? districtCode ?? province?.code ?? '';

  const cropList = useMemo(() => crops.data ?? [], [crops.data]);
  const isCustomCrop = cropCode === 'CUSTOM';
  const cleanCustomCrop = customCropName.trim();
  // A typed-in crop has a name and nothing else: we have no limits for it and must not invent any.
  // The same goes for a crop from our own list, which only adds an average harvest.
  const known = KNOWN_CROPS.find(({ key }) => key === cropCode);
  const listed = known && { code: 'CUSTOM', nameEn: known.name.en, nameKh: known.name.kh };
  const selectedCrop: LiveHarvestReport['crop'] | undefined = isCustomCrop
    ? cleanCustomCrop
      ? { code: 'CUSTOM', nameEn: cleanCustomCrop, nameKh: cleanCustomCrop }
      : undefined
    : (cropList.find(({ code }) => code === cropCode) ?? listed);

  const cropOptions = useMemo(
    () => [
      ...cropList.map(({ code, nameEn, nameKh }) => ({ value: code, en: nameEn, kh: nameKh })),
      ...KNOWN_CROPS.filter(({ key }) => !cropList.some(({ code }) => code === key)).map(({ key, name }) => ({ value: key, ...name })),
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
    setAiError(null);
    setQuotaReached(false);
    setIncomeDraft(EMPTY_INCOME);
    setAiDraft({ question: '', photo: null });
    setSave('idle');

    const id = ++checkRef.current;
    const locationCode = activeLocationCode || province.code;
    const patch = (change: Partial<LiveHarvestReport>) => setReport((prev) => (prev?.id === id ? { ...prev, ...change } : prev));

    setReport({
      id,
      place: exactPlace,
      locationCode,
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
      // A typed-in crop has no profile. The report then shows only the forecast it loads itself.
      if (selectedCrop.code === 'CUSTOM') return;
      const advisory = await getJson<CropAdvisory>(
        `/agriculture/advisory?code=${encodeURIComponent(locationCode)}&crop=${encodeURIComponent(selectedCrop.code)}`,
      );
      patch({ advisory });
    } catch (err) {
      if (checkRef.current !== id) return;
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
      if (checkRef.current === id) setLoading(false);
    }
  }

  async function saveThisField() {
    if (!report || !token || save === 'busy') return;
    const id = report.id;
    const crop = lang === 'kh' ? report.crop.nameKh : report.crop.nameEn;
    setSave('busy');
    let next: SaveState = 'saved';
    try {
      await saveField(token, {
        locationCode: report.locationCode,
        label: `${crop} · ${t.pick(report.place)}`.slice(0, 100),
        // Crop warnings need a crop profile, which a typed-in crop does not have.
        cropCode: report.crop.code === 'CUSTOM' ? undefined : report.crop.code,
      });
      saved.retry();
    } catch (err) {
      next = err instanceof SaveFieldError ? err.reason : 'other';
    }
    if (checkRef.current === id) setSave(next);
  }

  /** Step 2: On-demand AI generation — counts toward the user's normal daily AI quota. */
  async function runAiGenerate() {
    if (!report || aiLoading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAiLoading(true);
    setAiError(null);
    setQuotaReached(false);
    setReport((prev) => (prev ? { ...prev, aiText: '', sources: [], streaming: true } : prev));

    const prompt = fieldQuestion({
      lang,
      place: t.pick(report.place),
      crop: lang === 'kh' ? report.crop.nameKh : report.crop.nameEn,
      area: report.area,
      plantingDate: report.plantingDate,
      irrigated: report.water === 'irrigation',
      own: aiDraft.question,
      hasPhoto: aiDraft.photo !== null,
    });

    try {
      await streamAiAsk({
        code: report.locationCode,
        // 'CUSTOM' has no profile, so the backend adds no crop advisory. Left out, it would guess a crop from the text.
        crop: report.crop.code,
        question: prompt,
        image: aiDraft.photo,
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
          setAiError(
            t.L(
              'AI is busy right now — please wait a moment and click again.',
              'ប្រព័ន្ធ AI កំពុងមមាញឹកបន្តិច — សូមរង់ចាំមួយភ្លែត រួចចុចសាកម្ដងទៀត។',
            ),
          );
        } else {
          setAiError(
            msg ||
              t.L(
                "Couldn't get an AI answer right now — please try again.",
                'មិនអាចទទួលចម្លើយពី AI បានទេ — សូមសាកម្ដងទៀត។',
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

  const isSaved =
    report !== null &&
    savedList.some((f) => f.locationCode === report.locationCode && (f.cropCode ?? 'CUSTOM') === report.crop.code);

  return (
    <>
      <div className="print:hidden">
        <PageHeader title={t.L('Crop weather', 'អាកាសធាតុដំណាំ')}>
          {t.L(
            'Choose the nearest village and your crop to see the weather at your field.',
            'ជ្រើសរើសភូមិដែលនៅជិតបំផុត និងដំណាំរបស់អ្នក ដើម្បីមើលអាកាសធាតុនៅដីរបស់អ្នក។',
          )}
        </PageHeader>
      </div>

      {/* Interactive Farm Location Picker Map (Province -> District -> Commune -> Village) */}
      <section className={`mb-5 ${panelClass} print:hidden`}>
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
            {t.L('Check my field', 'ពិនិត្យដីរបស់ខ្ញុំ')}
          </button>
        </div>

        {savedList.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="text-[13px] font-medium text-fg2">{t.L('Saved fields', 'ដីដែលបានរក្សាទុក')}</p>
            {savedList.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => openSaved(f)}
                className="v2-press min-h-9 max-w-full truncate rounded-full border border-hair bg-surface px-3.5 text-[13px] font-medium leading-relaxed text-fg hover:border-accent/50"
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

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
                {t.L('Check this place →', 'ពិនិត្យទីតាំងនេះ →')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Weather at the chosen field */}
      <div ref={resultsRef}>
        <HarvestPreview
          className={panelClass}
          report={report}
          loading={loading}
          error={error}
          ai={{ busy: aiLoading, quotaReached, error: aiError, draft: aiDraft, onDraft: setAiDraft, onAsk: () => void runAiGenerate() }}
          income={incomeDraft}
          onIncome={setIncomeDraft}
          save={isSaved ? 'saved' : save}
          onSave={() => void saveThisField()}
          signedIn={Boolean(session)}
        />
      </div>

      {/* Popup Modal Form for Farm & Crop Details */}
      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={t.L('Your field', 'ដីដាំដុះរបស់អ្នក')}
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
            value={isCustomCrop || selectedCrop ? cropCode : ''}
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
                placeholder={t.L('e.g. Durian, Longan, Chilli', 'ឧ. ទុរេន, មៀន, ម្ទេស')}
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
              text={t.L('Could not load crops. Try again.', 'មិនអាចទាញយកបញ្ជីដំណាំបានទេ។ សូមព្យាយាមម្ដងទៀត។')}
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
                aria-describedby={areaError ? 'area-range crop-area-error' : 'area-range'}
                className="min-h-11 min-w-0 flex-1 text-[15px] text-fg placeholder:text-fg2"
                required
              />
              <span aria-hidden="true" className="text-xs text-fg2">
                {t.L('hectares', 'ហិកតា')}
              </span>
            </span>
              <span id="area-range" className="text-sm text-fg2">{MIN_AREA}–{MAX_AREA} {t.L('hectares', 'ហិកតា')}</span>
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
              <label className="flex min-h-11 rounded-full px-3 has-[:checked]:bg-accent/10 items-center gap-2">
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
              <label className="flex min-h-11 rounded-full px-3 has-[:checked]:bg-accent/10 items-center gap-2">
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
              : t.L('See field weather', 'មើលអាកាសធាតុនៅដី')}
          </button>
        </form>
      </Sheet>
    </>
  );
}
