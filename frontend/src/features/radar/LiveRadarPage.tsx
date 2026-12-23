'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { getJson } from '@/lib/api/client';
import { useResource } from '@/hooks/useResource';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import type { ProvinceStation, RadarLayerId, RainViewerFrame, WindAnimSpeed } from './CambodiaRadarCanvas';

const CambodiaRadarCanvas = dynamic(() => import('./CambodiaRadarCanvas'), { ssr: false });

type RadarMode = 'global' | 'cambodia';
type ForecastModel = 'ecmwf' | 'gfs' | 'icon';

interface LayerDef {
  id: RadarLayerId;
  windyOverlay: string;
  en: string;
  kh: string;
  unit: string;
  scale: Array<{ label: string; color: string }>;
  icon: string;
}

const RADAR_LAYERS: LayerDef[] = [
  {
    id: 'temp',
    windyOverlay: 'temp',
    en: 'Temperature',
    kh: 'សីតុណ្ហភាព',
    unit: '°C',
    icon: '🌡️',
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
    unit: '°C',
    icon: '☀️',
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
    unit: 'mm',
    icon: '🌧️',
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
    unit: 'dBZ',
    icon: '📡',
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
    unit: 'IR',
    icon: '🛰️',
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
    unit: '%',
    icon: '☁️',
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
    unit: 'km/h',
    icon: '💨',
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
    unit: 'km/h',
    icon: '🌬️',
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
    unit: 'hPa',
    icon: '🧭',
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
    unit: 'mm',
    icon: '⛈️',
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
    unit: '%',
    icon: '💧',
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
    unit: 'm',
    icon: '🌊',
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
    unit: 'µg/m³',
    icon: '🫧',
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
  satellite?: { infrared?: RainViewerFrame[] };
}

export function LiveRadarPage() {
  const { t, lang, setLang } = useLanguage();
  const { readings, commune } = useWeather();

  const [mode, setMode] = useState<RadarMode>('global');
  const [layer, setLayer] = useState<RadarLayerId>('wind');
  const [model, setModel] = useState<ForecastModel>('ecmwf');
  const [windSpeed, setWindSpeed] = useState<WindAnimSpeed>('normal');

  // RainViewer live frames for Cambodia Live Radar mode
  const [rainHost, setRainHost] = useState('');
  const [radarFrames, setRadarFrames] = useState<RainViewerFrame[]>([]);
  const [satFrames, setSatFrames] = useState<RainViewerFrame[]>([]);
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
        const sFrames = data.satellite?.infrared ?? [];
        setRadarFrames(rFrames);
        setSatFrames(sFrames);
        if (rFrames.length) setFrameIdx(Math.max(0, rFrames.length - 4));
      })
      .catch(() => {
        /* RainViewer is optional */
      });
    return () => {
      active = false;
    };
  }, []);

  const activeFrames = layer === 'satellite' || layer === 'clouds' ? satFrames : radarFrames;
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

  const centerLat = commune?.lat ?? 12.565;
  const centerLon = commune?.lon ?? 104.991;
  const windyUrl =
    `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km/h` +
    `&zoom=6&overlay=${encodeURIComponent(activeLayerDef.windyOverlay)}&product=${encodeURIComponent(model)}` +
    `&level=surface&lat=${centerLat.toFixed(3)}&lon=${centerLon.toFixed(3)}&detailLat=${centerLat.toFixed(3)}&detailLon=${centerLon.toFixed(3)}&marker=true`;

  const frameTimeLabel = activeFrame
    ? new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }).format(new Date(activeFrame.time * 1000))
    : t.L('Live now', 'ផ្ទាល់ឥឡូវ');

  return (
    <section className="glass-card flex h-[calc(100svh-24px)] w-full flex-col overflow-hidden rounded-[26px] shadow-[0_20px_54px_-22px_rgb(8_28_38/0.38)]">
      {/* Top Mode & Model Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-hair px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/overview"
            className="v2-press inline-flex min-h-10 items-center gap-1.5 rounded-2xl bg-well px-3.5 text-[13.5px] font-semibold text-fg hover:bg-fg/10"
          >
            ← {t.L('Back', 'ត្រឡប់ក្រោយ')}
          </Link>
          <div role="tablist" className="inline-flex rounded-2xl bg-well p-1">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'global'}
              onClick={() => setMode('global')}
              className={`v2-press rounded-xl px-3.5 py-1.5 text-[13.5px] font-semibold transition ${
                mode === 'global' ? 'bg-accent text-on-accent shadow-sm' : 'text-fg2 hover:text-fg'
              }`}
            >
              {t.L('Global Wind & Model', 'គំរូអាកាសធាតុសកល')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'cambodia'}
              onClick={() => setMode('cambodia')}
              className={`v2-press rounded-xl px-3.5 py-1.5 text-[13.5px] font-semibold transition ${
                mode === 'cambodia' ? 'bg-accent text-on-accent shadow-sm' : 'text-fg2 hover:text-fg'
              }`}
            >
              {t.L('Cambodia Live Radar', 'រ៉ាដាកម្ពុជាផ្ទាល់')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'global' ? (
            <div className="inline-flex items-center gap-1 rounded-2xl bg-well p-1 text-[12.5px] font-semibold">
              <span className="px-2 text-fg2">{t.L('Model:', 'គំរូ៖')}</span>
              {(['ecmwf', 'gfs', 'icon'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                  className={`rounded-xl px-2.5 py-1 uppercase transition ${
                    model === m ? 'bg-surface text-accent shadow-xs' : 'text-fg2 hover:text-fg'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-2xl bg-well p-1 text-[12.5px] font-semibold">
              <span className="px-2 text-fg2">{t.L('Wind Animation:', 'ចលនាខ្យល់៖')}</span>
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
                  className={`rounded-xl px-2.5 py-1 transition ${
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
            onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
            className="v2-press min-h-9 rounded-2xl bg-well px-3 text-[13px] font-semibold text-fg hover:bg-fg/10"
          >
            {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
          </button>
        </div>
      </div>

      {/* Full-Bleed Animated Radar Viewport */}
      <div className="relative isolate min-h-0 flex-1 w-full bg-[#0b1926]">
          {mode === 'global' ? (
            <iframe
              key={`${activeLayerDef.windyOverlay}-${model}`}
              src={windyUrl}
              title={t.L('Global live animated weather map', 'ផែនទីអាកាសធាតុមានចលនាសកល')}
              className="h-full w-full border-0"
              allow="geolocation"
              loading="lazy"
            />
          ) : (
            <CambodiaRadarCanvas
              layer={layer}
              windSpeed={windSpeed}
              stations={stations}
              rainHost={rainHost}
              activeFrame={activeFrame}
              lang={lang}
            />
          )}

          {/* Ventusky-Style Left Floating Layer Pills */}
          <aside
            aria-label={t.L('Weather layers', 'ស្រទាប់អាកាសធាតុ')}
            className="pointer-events-none absolute bottom-16 left-3 top-3 z-[450] flex max-w-[200px] flex-col gap-1 overflow-y-auto pr-1"
          >
            {RADAR_LAYERS.map((item) => {
              const active = item.id === layer;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLayer(item.id)}
                  className={`pointer-events-auto flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-left text-[12.5px] font-semibold backdrop-blur-md transition ${
                    active
                      ? 'bg-[#0f172a]/90 text-white ring-1 ring-amber-400/70 shadow-lg'
                      : 'bg-[#0f172a]/65 text-white/90 hover:bg-[#0f172a]/85'
                  }`}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full text-[13px] ${
                      active ? 'bg-amber-500 text-white' : 'bg-white/95 text-[#0f172a]'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{lang === 'kh' ? item.kh : item.en}</span>
                </button>
              );
            })}
          </aside>

          {/* Right-Side Ventusky Vertical Color Scale (Cambodia Live Radar mode) */}
          {mode === 'cambodia' && (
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
                {activeFrames.length > 1 ? (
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
                      `Live animated wind & ${activeLayerDef.en.toLowerCase()} across 25 Cambodia provinces`,
                      `ចលនាខ្យល់ និង${activeLayerDef.kh}ផ្ទាល់ទូទាំង ២៥ ខេត្តកម្ពុជា`,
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
