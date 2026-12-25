'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { getJson } from '@/lib/api/client';
import { IconPin } from '@/components/ui/Icons';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useResource } from '@/hooks/useResource';
import { useCommunesOf, useDistricts, useVillagesOf, type VillageItem } from '@/hooks/useWeatherData';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import {
  formatLayerMetric, METRIC_FIELD, metricValue, provinceReadingLabel, readingProvince, type RadarLayerId,
} from './radarMetrics';
import type {
  CommunePin,
  ProvinceStation,
  RainViewerFrame,
  VillagePin,
  WindAnimSpeed,
} from './CambodiaRadarCanvas';

const CambodiaRadarCanvas = dynamic(() => import('./CambodiaRadarCanvas'), { ssr: false });

type RadarMode = 'global' | 'cambodia';
type ForecastModel = 'ecmwf' | 'gfs' | 'icon';

interface LayerDef {
  id: RadarLayerId;
  windyOverlay: string;
  en: string;
  kh: string;
  descEn: string;
  descKh: string;
  unit: string;
  scale: Array<{ label: string; color: string }>;
}

function LayerIcon({ id, size = 14 }: { id: RadarLayerId; size?: number }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (id) {
    case 'temp':
    case 'feels':
      return <svg {...props}><path d="M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4.5 4.5 0 1 0 4 0z" /></svg>;
    case 'rain':
      return <svg {...props}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" /></svg>;
    case 'radar':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M12 12l5-5" /><circle cx="12" cy="12" r="4" /></svg>;
    case 'satellite':
      return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M4.93 4.93a10 10 0 0 1 14.14 0M7.76 7.76a6 6 0 0 1 8.48 0" /></svg>;
    case 'clouds':
      return <svg {...props}><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></svg>;
    case 'wind':
    case 'gust':
      return <svg {...props}><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2m10.6 11.4A2 2 0 1 0 14 16H2" /></svg>;
    case 'pressure':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="m16 8-3 5-5 3 3-5z" /></svg>;
    case 'thunder':
      return <svg {...props}><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" /></svg>;
    case 'humidity':
      return <svg {...props}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" /><path d="M9 14a3 3 0 0 0 3 3" /></svg>;
    case 'waves':
      return <svg {...props}><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /></svg>;
    case 'aqi':
      return <svg {...props}><circle cx="8" cy="12" r="2.5" /><circle cx="16" cy="9" r="3" /><circle cx="15" cy="17" r="2" /></svg>;
  }
}

const RADAR_LAYERS: LayerDef[] = [
  {
    id: 'temp',
    windyOverlay: 'temp',
    en: 'Temperature',
    kh: 'សីតុណ្ហភាព',
    descEn: 'Air temperature for the whole province.',
    descKh: 'សីតុណ្ហភាពខ្យល់សម្រាប់ខេត្តទាំងមូល។',
    unit: '°C',
    scale: [
      { label: '40°', color: '#dc2626' },
      { label: '34°', color: '#f97316' },
      { label: '29°', color: '#facc15' },
      { label: '24°', color: '#34d399' },
      { label: '18°', color: '#38bdf8' },
    ],
  },
  {
    id: 'feels',
    windyOverlay: 'temp',
    en: 'Feels like',
    kh: 'អារម្មណ៍សីតុណ្ហភាព',
    descEn: 'Heat index combining temperature, humidity, and wind.',
    descKh: 'សីតុណ្ហភាពដែលរាងកាយមានអារម្មណ៍ផ្អែកលើសំណើម និងខ្យល់។',
    unit: '°C',
    scale: [
      { label: '42°', color: '#dc2626' },
      { label: '36°', color: '#f97316' },
      { label: '30°', color: '#facc15' },
      { label: '25°', color: '#34d399' },
      { label: '20°', color: '#38bdf8' },
    ],
  },
  {
    id: 'rain',
    windyOverlay: 'rain',
    en: 'Precipitation',
    kh: 'ទឹកភ្លៀង',
    descEn: 'Rainfall intensity and accumulation across provinces.',
    descKh: 'កម្រិត និងបរិមាណទឹកភ្លៀងធ្លាក់តាមខេត្តនីមួយៗ។',
    unit: 'mm',
    scale: [
      { label: '40+', color: '#dc2626' },
      { label: '20', color: '#f97316' },
      { label: '8', color: '#facc15' },
      { label: '2', color: '#22c55e' },
      { label: '0', color: '#38bdf8' },
    ],
  },
  {
    id: 'radar',
    windyOverlay: 'radar',
    en: 'Radar',
    kh: 'រ៉ាដាភ្លៀង',
    descEn: 'Radar picture of moving rain. Province numbers show rain in mm.',
    descKh: 'រូបភាពរ៉ាដានៃភ្លៀងកំពុងផ្លាស់ទី។ លេខតាមខេត្តបង្ហាញទឹកភ្លៀងគិតជា ម.ម។',
    unit: 'dBZ',
    scale: [
      { label: '55', color: '#dc2626' },
      { label: '45', color: '#f97316' },
      { label: '35', color: '#facc15' },
      { label: '20', color: '#22c55e' },
      { label: '5', color: '#38bdf8' },
    ],
  },
  {
    id: 'satellite',
    windyOverlay: 'satellite',
    en: 'Satellite',
    kh: 'ផ្កាយរណប',
    descEn: 'The satellite picture is on the Windy map only. Province numbers show cloud cover.',
    descKh: 'រូបភាពផ្កាយរណបមានតែលើផែនទី Windy ប៉ុណ្ណោះ។ លេខតាមខេត្តបង្ហាញភាគរយពពកគ្របដណ្តប់។',
    unit: 'IR',
    scale: [
      { label: '100%', color: '#f1f5f9' },
      { label: '60%', color: '#94a3b8' },
      { label: '20%', color: '#38bdf8' },
    ],
  },
  {
    id: 'clouds',
    windyOverlay: 'clouds',
    en: 'Clouds',
    kh: 'ពពក',
    descEn: 'Total sky cloud coverage percentage.',
    descKh: 'ភាគរយនៃពពកគ្របដណ្តប់លើផ្ទៃមេឃ។',
    unit: '%',
    scale: [
      { label: '100%', color: '#f1f5f9' },
      { label: '50%', color: '#94a3b8' },
      { label: '0%', color: '#38bdf8' },
    ],
  },
  {
    id: 'wind',
    windyOverlay: 'wind',
    en: 'Wind speed',
    kh: 'ល្បឿនខ្យល់',
    descEn: 'Sustained surface wind speed and animated flow direction.',
    descKh: 'ល្បឿន និងទិសដៅខ្យល់បក់ផ្ទាល់លើផ្ទៃដី។',
    unit: 'km/h',
    scale: [
      { label: '55', color: '#c026d3' },
      { label: '40', color: '#f97316' },
      { label: '25', color: '#facc15' },
      { label: '12', color: '#22c55e' },
      { label: '0', color: '#38bdf8' },
    ],
  },
  {
    id: 'gust',
    windyOverlay: 'gust',
    en: 'Wind gusts',
    kh: 'ខ្យល់កន្ត្រាក់',
    descEn: 'Peak short-duration wind gusts useful for spraying & boating.',
    descKh: 'ល្បឿនខ្យល់កន្ត្រាក់ខ្លាំងបំផុត សម្រាប់ការបាញ់ថ្នាំ និងនេសាទ។',
    unit: 'km/h',
    scale: [
      { label: '60', color: '#c026d3' },
      { label: '45', color: '#f97316' },
      { label: '30', color: '#facc15' },
      { label: '15', color: '#22c55e' },
      { label: '0', color: '#38bdf8' },
    ],
  },
  {
    id: 'pressure',
    windyOverlay: 'pressure',
    en: 'Air pressure',
    kh: 'សម្ពាធខ្យល់',
    descEn: 'Sea-level atmospheric pressure indicating high/low weather systems.',
    descKh: 'សម្ពាធបរិយាកាសបង្ហាញពីប្រព័ន្ធសម្ពាធខ្ពស់ ឬទាប។',
    unit: 'hPa',
    scale: [
      { label: '1020', color: '#dc2626' },
      { label: '1012', color: '#22c55e' },
      { label: '1004', color: '#38bdf8' },
    ],
  },
  {
    id: 'thunder',
    windyOverlay: 'thunder',
    en: 'Thunderstorms',
    kh: 'ផ្គររន្ទះ',
    descEn: 'Convective storm activity and lightning risk.',
    descKh: 'សកម្មភាពព្យុះផ្គររន្ទះ និងហានិភ័យរន្ទះបាញ់។',
    unit: 'mm',
    scale: [
      { label: 'High', color: '#dc2626' },
      { label: 'Med', color: '#facc15' },
      { label: 'Low', color: '#38bdf8' },
    ],
  },
  {
    id: 'humidity',
    windyOverlay: 'rh',
    en: 'Humidity',
    kh: 'សំណើម',
    descEn: 'Relative air humidity affecting comfort and crop fungus risk.',
    descKh: 'សំណើមបរិយាកាសដែលប៉ះពាល់ដល់សុខភាព និងជំងឺដំណាំ។',
    unit: '%',
    scale: [
      { label: '95%', color: '#2563eb' },
      { label: '75%', color: '#38bdf8' },
      { label: '55%', color: '#34d399' },
      { label: '35%', color: '#facc15' },
    ],
  },
  {
    id: 'waves',
    windyOverlay: 'waves',
    en: 'Sea / Waves',
    kh: 'រលកសមុទ្រ',
    descEn: 'Coastal wave height and marine wind for Gulf of Thailand.',
    descKh: 'កម្ពស់រលកសមុទ្រ និងខ្យល់តាមតំបន់ឆ្នេរកម្ពុជា។',
    unit: 'm',
    scale: [
      { label: '3.0m', color: '#c026d3' },
      { label: '1.8m', color: '#f97316' },
      { label: '1.0m', color: '#22c55e' },
      { label: '0.3m', color: '#38bdf8' },
    ],
  },
  {
    id: 'aqi',
    windyOverlay: 'pm2p5',
    en: 'Air quality',
    kh: 'គុណភាពខ្យល់',
    descEn: 'Fine particulate matter (PM2.5) concentration in the air.',
    descKh: 'កំហាប់ធូលីល្អិត PM2.5 ក្នុងបរិយាកាស។',
    unit: 'µg/m³',
    scale: [
      { label: '110', color: '#9333ea' },
      { label: '60', color: '#dc2626' },
      { label: '35', color: '#f97316' },
      { label: '15', color: '#facc15' },
      { label: '0', color: '#22c55e' },
    ],
  },
];

interface ApiProvinceCoord {
  code: string;
  nameEn: string;
  nameKh: string;
  lat: number;
  lng: number;
}

interface RainViewerResponse {
  host: string;
  radar?: { past?: RainViewerFrame[]; nowcast?: RainViewerFrame[] };
}

export function LiveRadarPage() {
  const { t, lang, setLang } = useLanguage();
  const { readings, commune, communeCode, setCommuneCode } = useWeather();
  const isWide = useMediaQuery('(min-width: 768px)');

  const [mode, setMode] = useState<RadarMode>('global');
  const [layer, setLayer] = useState<RadarLayerId>('wind');
  const [layersOpen, setLayersOpen] = useState(false);
  const [hoveredLayer, setHoveredLayer] = useState<RadarLayerId | null>(null);
  const [model, setModel] = useState<ForecastModel>('ecmwf');
  const [windSpeed, setWindSpeed] = useState<WindAnimSpeed>('normal');

  // Province -> District -> Commune -> Village drill-down inspector state
  const [inspectorOpen, setInspectorOpen] = useState(false);

  // Open side panels automatically on tablet/desktop, keep collapsed on small phone screens
  useEffect(() => {
    setLayersOpen(isWide);
    setInspectorOpen(isWide);
  }, [isWide]);
  const [inspectProvince, setInspectProvince] = useState<string | null>(null);
  const [inspectDistrict, setInspectDistrict] = useState<string | null>(null);
  const [inspectCommune, setInspectCommune] = useState<CommunePin | null>(null);
  const [inspectVillage, setInspectVillage] = useState<VillageItem | null>(null);

  const districtsRes = useDistricts(inspectProvince);
  const communesRes = useCommunesOf(inspectDistrict);
  const villagesRes = useVillagesOf(inspectCommune?.code ?? null);

  // RainViewer live frames for Cambodia Live Radar mode
  const [rainHost, setRainHost] = useState('');
  const [radarFrames, setRadarFrames] = useState<RainViewerFrame[]>([]);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  const provinceCoords = useResource('radar:provinces', () =>
    getJson<ApiProvinceCoord[]>('/locations/provinces'),
  );

  useEffect(() => {
    let active = true;
    fetch('https://api.rainviewer.com/public/weather-maps.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: RainViewerResponse | null) => {
        if (!active || !data?.host) return;
        setRainHost(data.host);
        const rFrames = [...(data.radar?.past ?? []), ...(data.radar?.nowcast ?? [])];
        setRadarFrames(rFrames);
        if (rFrames.length) setFrameIdx(Math.max(0, rFrames.length - 4));
      })
      .catch(() => {
        /* RainViewer is optional */
      });
    return () => {
      active = false;
    };
  }, []);

  const showsRadar = layer === 'radar' || layer === 'rain';
  const activeFrames = showsRadar ? radarFrames : [];
  const safeFrameIdx = activeFrames.length ? frameIdx % activeFrames.length : 0;
  const activeFrame = activeFrames[safeFrameIdx] ?? null;

  useEffect(() => {
    if (mode !== 'cambodia' || !playing || activeFrames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % activeFrames.length);
    }, 900);
    return () => window.clearInterval(id);
  }, [mode, playing, activeFrames.length]);

  const stations = useMemo<ProvinceStation[]>(() => {
    const readingMap = readings.data?.data ?? {};
    return (provinceCoords.data ?? [])
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
      .map((p) => ({
        code: p.code,
        nameEn: p.nameEn,
        nameKh: p.nameKh,
        lat: p.lat,
        lng: p.lng,
        reading: readingMap[p.code],
      }));
  }, [provinceCoords.data, readings.data]);

  const activeLayerDef = RADAR_LAYERS.find((l) => l.id === layer) ?? RADAR_LAYERS[0];
  const hoveredLayerDef = hoveredLayer ? RADAR_LAYERS.find((l) => l.id === hoveredLayer) ?? null : null;

  const noProvinceData = t.L(
    'We have no province numbers for this. See the Windy map.',
    'យើងមិនមានលេខតាមខេត្តសម្រាប់ទិន្នន័យនេះទេ។ សូមមើលផែនទី Windy។',
  );

  const selectedStation = stations.find((s) => s.code === inspectProvince) ?? null;
  const readingStation = readingProvince(stations, inspectProvince, communeCode.slice(0, 2));
  const activeReading = readingStation?.reading;
  const readingLabel = readingStation
    ? provinceReadingLabel(lang === 'kh' ? readingStation.nameKh : readingStation.nameEn, lang)
    : '';
  const districtList = districtsRes.data?.data ?? [];
  const selectedDistrictObj = districtList.find((d) => d.code === inspectDistrict) ?? null;
  const communePins = useMemo<CommunePin[]>(
    () =>
      (communesRes.data?.data ?? [])
        .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon))
        .map((c) => ({ code: c.code, en: c.en, kh: c.kh, lat: c.lat, lon: c.lon })),
    [communesRes.data],
  );
  const villageList = villagesRes.data ?? [];

  const selectProvince = (code: string) => {
    setInspectProvince(code);
    setInspectDistrict(null);
    setInspectCommune(null);
    setInspectVillage(null);
    setInspectorOpen(true);
    if (!isWide) setLayersOpen(false);
  };
  const selectDistrict = (code: string) => {
    setInspectDistrict(code);
    setInspectCommune(null);
    setInspectVillage(null);
  };
  const selectCommune = (c: CommunePin) => {
    setInspectCommune(c);
    setInspectVillage(null);
    setCommuneCode(c.code);
  };
  const stepBackInspect = () => {
    if (inspectVillage) setInspectVillage(null);
    else if (inspectCommune) setInspectCommune(null);
    else if (inspectDistrict) setInspectDistrict(null);
    else if (inspectProvince) setInspectProvince(null);
  };

  const activeVillagePin = useMemo<VillagePin | null>(() => {
    if (!inspectVillage) return null;
    const lat =
      inspectVillage.lat !== null && Number.isFinite(inspectVillage.lat)
        ? inspectVillage.lat
        : inspectCommune?.lat ?? selectedStation?.lat;
    const lng =
      inspectVillage.lng !== null && Number.isFinite(inspectVillage.lng)
        ? inspectVillage.lng
        : inspectCommune?.lon ?? selectedStation?.lng;
    if (lat === undefined || lng === undefined) return null;
    return {
      code: inspectVillage.code,
      nameEn: inspectVillage.nameEn,
      nameKh: inspectVillage.nameKh,
      lat,
      lng,
    };
  }, [inspectVillage, inspectCommune, selectedStation]);

  const centerLat = activeVillagePin?.lat ?? inspectCommune?.lat ?? selectedStation?.lat ?? commune?.lat ?? 12.565;
  const centerLon = activeVillagePin?.lng ?? inspectCommune?.lon ?? selectedStation?.lng ?? commune?.lon ?? 104.991;
  const windyZoom = activeVillagePin ? 11 : inspectCommune ? 10 : inspectProvince ? 8 : 7;
  const windyUrl =
    `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km/h` +
    `&zoom=${windyZoom}&overlay=${encodeURIComponent(activeLayerDef.windyOverlay)}&product=${encodeURIComponent(model)}` +
    `&level=surface&lat=${centerLat.toFixed(3)}&lon=${centerLon.toFixed(3)}&detailLat=${centerLat.toFixed(3)}&detailLon=${centerLon.toFixed(3)}&marker=true`;

  const frameTimeLabel = activeFrame
    ? new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }).format(new Date(activeFrame.time * 1000))
    : showsRadar
      ? t.L('No radar image', 'គ្មានរូបភាពរ៉ាដា')
      : t.L('Latest readings', 'ទិន្នន័យចុងក្រោយ');

  return (
    <section className="glass-card flex h-[calc(100svh-24px)] w-full flex-col overflow-hidden rounded-3xl">
      <h1 className="sr-only">{t.L('Live weather map', 'ផែនទីអាកាសធាតុផ្ទាល់')}</h1>
      {/* Top Mode & Model Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-hair px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="v2-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-well px-4 text-[13.5px] font-medium text-fg hover:bg-fg/10"
          >
            ← {t.L('Back', 'ត្រឡប់ក្រោយ')}
          </Link>
          <div role="tablist" className="inline-flex rounded-full bg-well p-1">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'global'}
              onClick={() => setMode('global')}
              className={`v2-press rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors ${
                mode === 'global' ? 'bg-accent text-on-accent' : 'text-fg2 hover:text-fg'
              }`}
            >
              {t.L('Global Wind & Model', 'គំរូអាកាសធាតុសកល')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'cambodia'}
              onClick={() => setMode('cambodia')}
              className={`v2-press rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors ${
                mode === 'cambodia' ? 'bg-accent text-on-accent' : 'text-fg2 hover:text-fg'
              }`}
            >
              {t.L('Cambodia Live Radar', 'រ៉ាដាកម្ពុជាផ្ទាល់')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'global' ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-well p-1 text-[12.5px] font-medium">
              <span className="px-2.5 text-fg2">{t.L('Model:', 'គំរូ៖')}</span>
              {(['ecmwf', 'gfs', 'icon'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                  className={`rounded-full px-3 py-1 uppercase transition-colors ${
                    model === m ? 'bg-surface text-accent shadow-xs' : 'text-fg2 hover:text-fg'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-full bg-well p-1 text-[12.5px] font-medium">
              <span className="px-2.5 text-fg2">{t.L('Wind Animation:', 'ចលនាខ្យល់៖')}</span>
              {(
                [
                  { id: 'normal', label: t.L('Normal', 'ធម្មតា') },
                  { id: 'fast', label: t.L('Fast', 'លឿន') },
                  { id: 'off', label: t.L('Off', 'បិទ') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setWindSpeed(opt.id)}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    windSpeed === opt.id ? 'bg-surface text-accent shadow-xs' : 'text-fg2 hover:text-fg'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setInspectorOpen((v) => !v);
              if (!isWide) setLayersOpen(false);
            }}
            className={`v2-press min-h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
              inspectorOpen ? 'bg-accent text-on-accent' : 'bg-well text-fg hover:bg-fg/10'
            }`}
          >
            {t.L('Inspect Area', 'ពិនិត្យតំបន់')}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
            className="v2-press min-h-9 rounded-full bg-well px-3.5 text-[13px] font-medium text-fg hover:bg-fg/10"
          >
            {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
          </button>
        </div>
      </div>

      {/* Full-Bleed Animated Radar Viewport */}
      <div className="relative isolate min-h-0 flex-1 w-full bg-[#0b1926]">
          {mode === 'global' ? (
            <iframe
              key={`${activeLayerDef.windyOverlay}-${model}-${inspectProvince ?? 'kh'}-${inspectCommune?.code ?? 'none'}-${activeVillagePin?.code ?? 'none'}`}
              src={windyUrl}
              title={t.L('Global live animated weather map', 'ផែនទីអាកាសធាតុមានចលនាសកល')}
              className="h-full w-full border-0"
              allow="geolocation"
              loading="eager"
            />
          ) : (
            <CambodiaRadarCanvas
              layer={layer}
              windSpeed={windSpeed}
              stations={stations}
              rainHost={rainHost}
              activeFrame={activeFrame}
              lang={lang}
              focusProvince={inspectProvince}
              communePins={communePins}
              focusCommune={inspectCommune}
              focusVillage={activeVillagePin}
              onSelectProvince={selectProvince}
              onSelectCommune={selectCommune}
            />
          )}

          {/* Ventusky-Style Left Floating Layer Toggle + Pills */}
          <aside
            aria-label={t.L('Weather layers', 'ស្រទាប់អាកាសធាតុ')}
            onMouseLeave={() => setHoveredLayer(null)}
            className="pointer-events-none absolute bottom-16 left-3 top-3 z-[450] flex max-w-[215px] flex-col gap-1 overflow-y-auto pr-1"
          >
            <button
              type="button"
              onClick={() => {
                setLayersOpen((v) => !v);
                if (!isWide) setInspectorOpen(false);
              }}
              aria-expanded={layersOpen}
              className="pointer-events-auto flex items-center justify-between gap-2 rounded-full border border-white/15 bg-[#0c1821]/88 py-1.5 pl-1.5 pr-3.5 text-left text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-[#0c1821]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
                  <LayerIcon id={activeLayerDef.id} />
                </span>
                <span className="truncate">
                  {layersOpen
                    ? t.L('Hide layers', 'លាក់ស្រទាប់')
                    : lang === 'kh'
                      ? activeLayerDef.kh
                      : activeLayerDef.en}
                </span>
              </span>
              <span className="shrink-0 text-[11px] text-white/75">{layersOpen ? '✕' : '▾'}</span>
            </button>

            {layersOpen && readingLabel && (
              <p className="rounded-full bg-[#0c1821]/72 px-3 py-1 text-[11px] text-white/80 backdrop-blur-md">{readingLabel}</p>
            )}

            {layersOpen &&
              RADAR_LAYERS.map((item) => {
                const active = item.id === layer;
                const live = formatLayerMetric(item.id, activeReading, lang);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setLayer(item.id);
                      if (!isWide) setLayersOpen(false);
                    }}
                    onMouseEnter={() => setHoveredLayer(item.id)}
                    onFocus={() => setHoveredLayer(item.id)}
                    onBlur={() => setHoveredLayer((cur) => (cur === item.id ? null : cur))}
                    className={`pointer-events-auto flex items-center justify-between gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-left text-[12.5px] font-medium backdrop-blur-md transition-colors ${
                      active
                        ? 'border-white/25 bg-[#0c1821]/95 text-white'
                        : 'border-white/10 bg-[#0c1821]/72 text-white/88 hover:bg-[#0c1821]/90'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full ${
                          active ? 'bg-accent text-on-accent' : 'bg-white/10 text-white/80'
                        }`}
                      >
                        <LayerIcon id={item.id} />
                      </span>
                      <span className="truncate">{lang === 'kh' ? item.kh : item.en}</span>
                    </span>
                    {metricValue(item.id, activeReading) !== null && (
                      <span className="shrink-0 text-[11px] font-medium text-sky-300 tabular-nums">
                        {live.value.replace(/\s+[NSEW]{1,3}$/, '')}
                      </span>
                    )}
                  </button>
                );
              })}
          </aside>

          {/* Floating Layer Hover Info Card */}
          {hoveredLayerDef && (
            <div className="pointer-events-none absolute left-[228px] top-3 z-[455] hidden w-[252px] rounded-3xl border border-white/14 bg-[#0c1821]/92 p-3.5 text-white backdrop-blur-md sm:block">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  <LayerIcon id={hoveredLayerDef.id} />
                  <span>{lang === 'kh' ? hoveredLayerDef.kh : hoveredLayerDef.en}</span>
                </span>
                <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[12px] font-medium text-sky-300 tabular-nums">
                  {formatLayerMetric(hoveredLayerDef.id, activeReading, lang).value}
                </span>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-white/75">
                {METRIC_FIELD[hoveredLayerDef.id] === null
                  ? noProvinceData
                  : lang === 'kh' ? hoveredLayerDef.descKh : hoveredLayerDef.descEn}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-white/70">
                <IconPin size={13} className="shrink-0" />
                <span className="truncate">{readingLabel}</span>
              </p>
            </div>
          )}

          {/* Right-Side Province -> District -> Commune -> Village Drill-Down Inspector */}
          {inspectorOpen && (
            <aside
              aria-label={t.L('Area inspector', 'ពិនិត្យតំបន់តាមថ្នាក់')}
              className={`pointer-events-auto absolute top-3 z-[460] flex max-h-[calc(100%-84px)] w-[280px] flex-col overflow-hidden rounded-3xl border border-white/14 bg-[#0c1821]/88 text-white backdrop-blur-md sm:w-[300px] ${
                mode === 'cambodia' ? 'right-14' : 'right-3'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/12 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-sky-300">
                    {!inspectProvince
                      ? t.L('Step 1 · 25 provinces', 'ថ្នាក់ទី ១ · ខេត្តទាំង ២៥')
                      : !inspectDistrict
                        ? t.L('Step 2 · Districts', 'ថ្នាក់ទី ២ · ស្រុក / ខណ្ឌ')
                        : !inspectCommune
                          ? t.L('Step 3 · Communes', 'ថ្នាក់ទី ៣ · ឃុំ / សង្កាត់')
                          : t.L('Step 4 · Villages', 'ថ្នាក់ទី ៤ · ភូមិ')}
                  </p>
                  <p className="truncate text-[14px] font-medium">
                    {inspectCommune
                      ? lang === 'kh' ? inspectCommune.kh : inspectCommune.en
                      : selectedDistrictObj
                        ? t.pick(selectedDistrictObj)
                        : selectedStation
                          ? lang === 'kh' ? selectedStation.nameKh : selectedStation.nameEn
                          : t.L('Cambodia', 'កម្ពុជា')}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {inspectProvince && (
                    <button
                      type="button"
                      onClick={stepBackInspect}
                      className="rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-medium hover:bg-white/22"
                    >
                      ←
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    aria-label={t.L('Close inspector', 'បិទ')}
                    className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] hover:bg-white/20"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Live weather snapshot for selected province */}
              {selectedStation && (
                <p className="bg-white/5 px-3.5 pt-2 text-[11.5px] text-white/75">
                  {readingLabel}
                  {!selectedStation.reading && ` · ${t.L('No data', 'គ្មានទិន្នន័យ')}`}
                </p>
              )}
              {selectedStation?.reading && (
                <div className="grid grid-cols-3 gap-1.5 border-b border-white/15 bg-white/5 px-3 py-2 text-center text-[11.5px]">
                  <div className="rounded-2xl bg-white/8 py-1.5">
                    <span className="block text-[10px] text-white/65">{t.L('Temp', 'សីតុណ្ហភាព')}</span>
                    <strong className="font-medium tabular-nums">{Math.round(selectedStation.reading.tempC)}°C</strong>
                  </div>
                  <div className="rounded-2xl bg-white/8 py-1.5">
                    <span className="block text-[10px] text-white/65">{t.L('Wind', 'ខ្យល់')}</span>
                    <strong className="font-medium tabular-nums">{Math.round(selectedStation.reading.windKmh)} km/h</strong>
                  </div>
                  <div className="rounded-2xl bg-white/8 py-1.5">
                    <span className="block text-[10px] text-white/65">{t.L('Humidity', 'សំណើម')}</span>
                    <strong className="font-medium tabular-nums">{Math.round(selectedStation.reading.humidity)}%</strong>
                  </div>
                </div>
              )}

              {/* Drill-down scrollable list */}
              <div className="flex-1 overflow-y-auto p-2">
                {!inspectProvince ? (
                  <ul className="space-y-1">
                    {stations.map((st) => (
                      <li key={st.code}>
                        <button
                          type="button"
                          onClick={() => selectProvince(st.code)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition hover:bg-white/12"
                        >
                          <span className="truncate font-medium">{lang === 'kh' ? st.nameKh : st.nameEn}</span>
                          <span className="shrink-0 text-[12px] font-semibold text-cyan-300 tabular-nums">
                            {st.reading ? `${Math.round(st.reading.tempC)}°` : '–'} ›
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : !inspectDistrict ? (
                  <ul className="space-y-1">
                    {districtList.length ? (
                      districtList.map((d) => (
                        <li key={d.code}>
                          <button
                            type="button"
                            onClick={() => selectDistrict(d.code)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition hover:bg-white/12"
                          >
                            <span className="truncate font-medium">{t.pick(d)}</span>
                            <span className="text-white/60">›</span>
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="px-2 py-3 text-center text-[12.5px] text-white/65">{t.L('Loading districts…', 'កំពុងផ្ទុកស្រុក/ខណ្ឌ…')}</li>
                    )}
                  </ul>
                ) : !inspectCommune ? (
                  <ul className="space-y-1">
                    {communePins.length ? (
                      communePins.map((c) => (
                        <li key={c.code}>
                          <button
                            type="button"
                            onClick={() => selectCommune(c)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition hover:bg-white/12"
                          >
                            <span className="truncate font-medium">{lang === 'kh' ? c.kh : c.en}</span>
                            <span className="text-white/60">›</span>
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="px-2 py-3 text-center text-[12.5px] text-white/65">{t.L('Loading communes…', 'កំពុងផ្ទុកឃុំ/សង្កាត់…')}</li>
                    )}
                  </ul>
                ) : (
                  <div className="space-y-2.5 p-1">
                    <p className="text-[12px] font-semibold text-white/80">
                      {t.L(`Villages (${villageList.length}) · Click to inspect`, `ភូមិទាំងអស់ (${t.digits(villageList.length)}) · ចុចដើម្បីពិនិត្យ`)}
                    </p>
                    {villageList.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {villageList.map((v) => {
                          const selected = inspectVillage?.code === v.code;
                          return (
                            <button
                              key={v.code}
                              type="button"
                              onClick={() => setInspectVillage(selected ? null : v)}
                              className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                                selected
                                  ? 'border-amber-400 bg-amber-400/25 text-amber-200 ring-1 ring-amber-400/60'
                                  : 'border-white/15 bg-white/10 text-white/95 hover:border-cyan-300/60 hover:bg-white/20'
                              }`}
                            >
                              {lang === 'kh' ? v.nameKh : v.nameEn}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[12px] text-white/65">{t.L('Loading villages…', 'កំពុងផ្ទុកបញ្ជីភូមិ…')}</p>
                    )}

                    {inspectVillage && (
                      <div className="rounded-2xl border border-amber-400/35 bg-amber-400/10 p-3 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="flex min-w-0 items-center gap-1.5 truncate text-[13px] font-medium text-white">
                            <IconPin size={13} className="shrink-0 text-sky-300" />
                            <span className="truncate">{lang === 'kh' ? inspectVillage.nameKh : inspectVillage.nameEn}</span>
                          </strong>
                          <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10.5px] text-white/75">
                            {inspectVillage.code}
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-white/80">
                          {lang === 'kh' ? inspectCommune.kh : inspectCommune.en}
                          {selectedDistrictObj ? ` · ${t.pick(selectedDistrictObj)}` : ''}
                        </p>
                        <p className="mt-1 text-[11.5px] text-white/80">{readingLabel}</p>
                        <p className="text-[11.5px] font-medium text-amber-200">
                          {formatLayerMetric(layer, activeReading, lang).label}:{' '}
                          {formatLayerMetric(layer, activeReading, lang).value}
                        </p>
                        {activeVillagePin && (
                          <p className="mt-0.5 font-mono text-[11px] text-cyan-300/90">
                            {activeVillagePin.lat.toFixed(4)}°N, {activeVillagePin.lng.toFixed(4)}°E
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      <Link
                        href="/"
                        className="flex-1 rounded-full bg-accent py-2 text-center text-[12.5px] font-medium text-on-accent"
                      >
                        {t.L('Open Forecast', 'មើលការព្យាករណ៍')}
                      </Link>
                      <Link
                        href="/chat"
                        className="flex-1 rounded-full bg-white/15 py-2 text-center text-[12.5px] font-medium text-white hover:bg-white/25"
                      >
                        {t.L('Ask AI', 'សួរ AI')}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}

          {/* Right-Side Ventusky Vertical Color Scale (Cambodia Live Radar mode) */}
          {mode === 'cambodia' && METRIC_FIELD[layer] !== null && (
            <div className="pointer-events-none absolute bottom-16 right-3 z-[450] overflow-hidden rounded-xl border border-white/25 bg-[#0f172a]/80 text-center text-[11px] font-bold text-white shadow-lg backdrop-blur-md">
              <div className="border-b border-white/15 px-2 py-1 text-[10px] text-white/80">{activeLayerDef.unit}</div>
              {activeLayerDef.scale.map((s) => (
                <div
                  key={s.label}
                  className="px-2 py-1 leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
                  style={{ backgroundColor: s.color }}
                >
                  {s.label}
                </div>
              ))}
            </div>
          )}

          {/* Bottom Play/Pause Timeline Bar (Cambodia Live Radar mode) */}
          {mode === 'cambodia' && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[450] flex items-center gap-2.5">
              <div className="pointer-events-auto flex w-full items-center gap-3 rounded-2xl border border-white/20 bg-[#0f172a]/82 px-3.5 py-2 text-white shadow-xl backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? t.L('Pause animation', 'ផ្អាក') : t.L('Play animation', 'លេង')}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  {playing ? '❚❚' : '▶'}
                </button>
                <span className="shrink-0 rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold tabular-nums">
                  {frameTimeLabel}
                </span>
                {METRIC_FIELD[layer] === null ? (
                  <span className="flex-1 text-[12px] text-white/75">{noProvinceData}</span>
                ) : activeFrames.length > 1 ? (
                  <input
                    type="range"
                    min={0}
                    max={activeFrames.length - 1}
                    value={safeFrameIdx}
                    onChange={(e) => {
                      setPlaying(false);
                      setFrameIdx(Number(e.target.value));
                    }}
                    aria-label={t.L('Radar timeline', 'ពេលវេលារ៉ាដា')}
                    className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                  />
                ) : (
                  <span className="flex-1 text-[12px] text-white/75">
                    {t.L(
                      'Illustration from one reading per province, not measured wind between them',
                      'រូបគំនូរពីទិន្នន័យមួយក្នុងមួយខេត្ត មិនមែនជាខ្យល់ដែលវាស់នៅចន្លោះខេត្តទេ',
                    )}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
  );
}
