'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getJson } from '@/lib/api/client';
import type { Reading } from '@/types/api';
import { formatLayerMetric, metricValue, provinceReadingLabel, type RadarLayerId } from './radarMetrics';

export type { RadarLayerId };

export type WindAnimSpeed = 'normal' | 'fast' | 'off';

export interface ProvinceStation {
  code: string;
  nameEn: string;
  nameKh: string;
  lat: number;
  lng: number;
  reading?: Reading;
}

export interface RainViewerFrame {
  time: number;
  path: string;
}

export interface CommunePin {
  code: string;
  en: string;
  kh: string;
  lat: number;
  lon: number;
}

export interface VillagePin {
  code: string;
  nameEn: string;
  nameKh: string;
  lat: number;
  lng: number;
}

interface Props {
  layer: RadarLayerId;
  windSpeed: WindAnimSpeed;
  stations: ProvinceStation[];
  rainHost: string;
  activeFrame: RainViewerFrame | null;
  lang: 'en' | 'kh';
  focusProvince?: string | null;
  communePins?: CommunePin[];
  focusCommune?: CommunePin | null;
  focusVillage?: VillagePin | null;
  onSelectProvince?: (code: string) => void;
  onSelectCommune?: (commune: CommunePin) => void;
}

const COMPASS_DEG: Record<string, number> = {
  N: 0, NNE: 22.5, NE: 45, ENE: 67.5,
  E: 90, ESE: 112.5, SE: 135, SSE: 157.5,
  S: 180, SSW: 202.5, SW: 225, WSW: 247.5,
  W: 270, WNW: 292.5, NW: 315, NNW: 337.5,
};

/** Null when the direction or speed is missing, so that province is left out of the animation. */
function windVector(windDir: string | null | undefined, windKmh: number | null | undefined): { vx: number; vy: number } | null {
  const fromDeg = COMPASS_DEG[(windDir ?? '').toUpperCase()];
  if (fromDeg === undefined || typeof windKmh !== 'number' || !Number.isFinite(windKmh)) return null;
  // Wind blows FROM fromDeg -> TO (fromDeg + 180)
  const toRad = (((fromDeg + 180) % 360) * Math.PI) / 180;
  const speed = Math.max(4, Math.min(windKmh, 60));
  return {
    vx: Math.sin(toRad) * (speed / 14),
    vy: -Math.cos(toRad) * (speed / 14),
  };
}

function formatBadge(layer: RadarLayerId, val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '–';
  switch (layer) {
    case 'temp':
    case 'feels':
      return `${Math.round(val)}°`;
    case 'rain':
    case 'radar':
      return `${val.toFixed(1)}mm`;
    case 'clouds':
    case 'satellite':
    case 'humidity':
      return `${Math.round(val)}%`;
    default:
      return `${Math.round(val)}`;
  }
}

function buildRichTooltip(title: string, r: Reading | undefined, layer: RadarLayerId, lang: 'en' | 'kh', provinceName: string): string {
  const active = formatLayerMetric(layer, r, lang);
  const scope = `<div style="font-size:11px;color:#475569;">${provinceReadingLabel(provinceName, lang)}</div>`;
  if (!r) return `<strong>${title}</strong>${scope}<div style="font-size:11px;">${active.value}</div>`;
  const rainText = r.rainMm > 0 ? ` · ${r.rainMm.toFixed(1)} mm` : '';
  return (
    `<div style="min-width:140px;line-height:1.35;">` +
    `<div style="font-weight:600;font-size:12.5px;margin-bottom:2px;">${title}</div>` +
    scope +
    `<div style="font-weight:500;color:#0f5f73;font-size:11.5px;">${active.label}: ${active.value}</div>` +
    `<div style="font-size:11px;color:#475569;margin-top:2px;">${Math.round(r.tempC)}°C · ${Math.round(r.humidity)}% · ${Math.round(r.windKmh)} km/h ${r.windDir || ''}${rainText}</div>` +
    `</div>`
  );
}

function colorForValue(layer: RadarLayerId, val: number): [number, number, number] {
  const lerp = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
  const ramp = (v: number, stops: Array<[number, [number, number, number]]>): [number, number, number] => {
    if (v <= stops[0][0]) return stops[0][1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [v0, c0] = stops[i];
      const [v1, c1] = stops[i + 1];
      if (v <= v1) return lerp(c0, c1, (v - v0) / Math.max(0.0001, v1 - v0));
    }
    return stops[stops.length - 1][1];
  };

  if (layer === 'temp' || layer === 'feels') {
    return ramp(val, [
      [18, [56, 189, 248]],
      [24, [52, 211, 153]],
      [29, [250, 204, 21]],
      [34, [249, 115, 22]],
      [39, [220, 38, 38]],
    ]);
  }
  if (layer === 'humidity') {
    return ramp(val, [
      [35, [250, 204, 21]],
      [55, [52, 211, 153]],
      [75, [56, 189, 248]],
      [95, [37, 99, 235]],
    ]);
  }
  if (layer === 'wind' || layer === 'gust') {
    return ramp(val, [
      [0, [56, 189, 248]],
      [12, [34, 197, 94]],
      [25, [250, 204, 21]],
      [40, [249, 115, 22]],
      [55, [192, 38, 211]],
    ]);
  }
  if (layer === 'aqi') {
    return ramp(val, [
      [0, [34, 197, 94]],
      [15, [250, 204, 21]],
      [35, [249, 115, 22]],
      [60, [220, 38, 38]],
      [110, [147, 51, 234]],
    ]);
  }
  if (layer === 'clouds' || layer === 'satellite') {
    return ramp(val, [
      [0, [56, 189, 248]],
      [50, [148, 163, 184]],
      [100, [241, 245, 249]],
    ]);
  }
  return ramp(val, [
    [0, [56, 189, 248]],
    [2, [34, 197, 94]],
    [8, [250, 204, 21]],
    [20, [249, 115, 22]],
    [40, [220, 38, 38]],
  ]);
}

function extractProvinceCode(props?: Record<string, unknown>): string | null {
  if (!props) return null;
  for (const [key, val] of Object.entries(props)) {
    if (/^(adm1_pcode|hrpcode|province_code|pro_code|code|pcode|gid_1|PRO_CODE_1)$/i.test(key)) {
      const cleaned = String(val ?? '').replace(/^KH/i, '').trim();
      if (/^\d{1,2}$/.test(cleaned)) return cleaned.padStart(2, '0');
    }
  }
  return null;
}

export default function CambodiaRadarCanvas({
  layer,
  windSpeed,
  stations,
  rainHost,
  activeFrame,
  lang,
  focusProvince,
  communePins,
  focusCommune,
  focusVillage,
  onSelectProvince,
  onSelectCommune,
}: Props) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);
  const communeGroupRef = useRef<L.LayerGroup | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const provinceBoundsRef = useRef<Map<string, L.LatLngBounds>>(new Map());

  const stateRef = useRef({ layer, windSpeed, stations, lang, onSelectProvince, onSelectCommune });
  stateRef.current = { layer, windSpeed, stations, lang, onSelectProvince, onSelectCommune };

  // 1. Initialize Leaflet map once
  useEffect(() => {
    const el = mapElRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [12.565, 104.991],
      zoom: 7,
      minZoom: 5,
      maxZoom: 15,
      zoomControl: false,
      attributionControl: false,
    });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    // Esri World Imagery + Dark Boundaries for crisp Ventusky-style contrast
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
    }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      opacity: 0.85,
    }).addTo(map);

    markerGroupRef.current = L.layerGroup().addTo(map);
    communeGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.fitBounds(
      [
        [10.15, 102.25],
        [14.75, 107.68],
      ],
      { padding: [24, 24] },
    );

    // Highlight Cambodia & all 25 provincial borders from live GeoJSON (clickable to drill down)
    let cancelled = false;
    getJson<{ features?: unknown[]; data?: { features?: unknown[] } }>('/map/boundaries/province')
      .then((res) => {
        if (cancelled || !mapRef.current) return;
        const features = res.features ?? res.data?.features ?? [];
        if (!features.length) return;
        provinceBoundsRef.current.clear();
        const geo = L.geoJSON(
          { type: 'FeatureCollection', features } as unknown as GeoJSON.GeoJsonObject,
          {
            style: {
              color: '#38bdf8',
              weight: 1.6,
              opacity: 0.9,
              fillColor: '#38bdf8',
              fillOpacity: 0.08,
            },
            onEachFeature: (feature, featureLayer) => {
              const code = extractProvinceCode(feature.properties as Record<string, unknown> | undefined);
              if (!code) return;
              if ('getBounds' in featureLayer && typeof featureLayer.getBounds === 'function') {
                provinceBoundsRef.current.set(code, (featureLayer as L.Polygon).getBounds());
              }
              featureLayer.on('click', () => {
                stateRef.current.onSelectProvince?.(code);
              });
            },
          },
        ).addTo(mapRef.current);
        geoLayerRef.current = geo;
      })
      .catch(() => {
        /* GeoJSON highlight is optional */
      });

    const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    ro.observe(el);

    return () => {
      cancelled = true;
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      radarLayerRef.current = null;
      markerGroupRef.current = null;
      communeGroupRef.current = null;
      geoLayerRef.current = null;
    };
  }, []);

  // 2. Sync the RainViewer rain radar image. RainViewer stopped its satellite images on 1 January 2026.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      radarLayerRef.current.remove();
      radarLayerRef.current = null;
    }

    const showRainViewer = (layer === 'radar' || layer === 'rain') && activeFrame && rainHost;
    if (showRainViewer) {
      radarLayerRef.current = L.tileLayer(`${rainHost}${activeFrame.path}/256/{z}/{x}/{y}/2/1_1.png`, {
        opacity: 0.65,
        zIndex: 250,
        maxNativeZoom: 7,
        attribution: 'Radar &copy; RainViewer',
      }).addTo(map);
    }
  }, [layer, activeFrame, rainHost]);

  // 3. Render province live reading badges on map
  useEffect(() => {
    const group = markerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const st of stations) {
      const val = metricValue(layer, st.reading);
      const badge = formatBadge(layer, val);
      const name = lang === 'kh' ? st.nameKh : st.nameEn;
      const [r, g, b] = val !== null ? colorForValue(layer, val) : [100, 116, 139];

      const icon = L.divIcon({
        className: 'radar-station-badge',
        html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(10,22,32,0.78);color:#fff;border:1.5px solid rgb(${r},${g},${b});font-size:11.5px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.4);backdrop-filter:blur(6px);"><span>${badge}</span></div>`,
        iconSize: [44, 22],
        iconAnchor: [22, 11],
      });

      const marker = L.marker([st.lat, st.lng], { icon });
      marker.bindTooltip(buildRichTooltip(name, st.reading, layer, lang, name), {
        direction: 'top',
        offset: [0, -10],
      });
      marker.on('click', () => {
        stateRef.current.onSelectProvince?.(st.code);
      });
      marker.addTo(group);
    }
  }, [stations, layer, lang]);

  // 3b. Highlight focused province & fly camera smoothly on drill-down
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.setStyle((feature) => {
        const code = extractProvinceCode(feature?.properties as Record<string, unknown> | undefined);
        const isFocused = Boolean(focusProvince && code === focusProvince);
        return {
          color: isFocused ? '#facc15' : '#38bdf8',
          weight: isFocused ? 2.8 : 1.4,
          opacity: isFocused ? 1 : focusProvince ? 0.55 : 0.85,
          fillColor: isFocused ? '#facc15' : '#38bdf8',
          fillOpacity: isFocused ? 0.14 : 0.05,
        };
      });
    }

    if (focusVillage && Number.isFinite(focusVillage.lat) && Number.isFinite(focusVillage.lng)) {
      map.flyTo([focusVillage.lat, focusVillage.lng], 14, { duration: 0.65 });
    } else if (focusCommune && Number.isFinite(focusCommune.lat) && Number.isFinite(focusCommune.lon)) {
      map.flyTo([focusCommune.lat, focusCommune.lon], 12, { duration: 0.65 });
    } else if (focusProvince) {
      const b = provinceBoundsRef.current.get(focusProvince);
      if (b) map.flyToBounds(b, { padding: [36, 36], maxZoom: 10, duration: 0.65 });
    } else {
      map.flyToBounds(
        [
          [10.15, 102.25],
          [14.75, 107.68],
        ],
        { padding: [24, 24], duration: 0.65 },
      );
    }
  }, [focusProvince, focusCommune, focusVillage]);

  // 3c. Render clickable commune pins & selected village marker when drilling down
  useEffect(() => {
    const group = communeGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const province = stations.find((s) => s.code === focusProvince);
    const activeReading = province?.reading;
    const provinceName = province ? (lang === 'kh' ? province.nameKh : province.nameEn) : '';

    for (const c of communePins ?? []) {
      if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) continue;
      const isSelected = focusCommune?.code === c.code;
      const m = L.circleMarker([c.lat, c.lon], {
        radius: isSelected ? 8 : 5.5,
        color: '#ffffff',
        weight: isSelected ? 2.5 : 1.4,
        fillColor: isSelected ? '#f59e0b' : '#0ea5e9',
        fillOpacity: 0.92,
      });
      m.bindTooltip(buildRichTooltip(lang === 'kh' ? c.kh : c.en, activeReading, layer, lang, provinceName), {
        permanent: isSelected && !focusVillage,
        direction: 'top',
        offset: [0, -8],
      });
      m.on('click', () => stateRef.current.onSelectCommune?.(c));
      m.addTo(group);
    }

    if (focusVillage && Number.isFinite(focusVillage.lat) && Number.isFinite(focusVillage.lng)) {
      const vm = L.circleMarker([focusVillage.lat, focusVillage.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 3,
        fillColor: '#facc15',
        fillOpacity: 1,
      });
      vm.bindTooltip(buildRichTooltip(lang === 'kh' ? focusVillage.nameKh : focusVillage.nameEn, activeReading, layer, lang, provinceName), {
        permanent: true,
        direction: 'top',
        offset: [0, -10],
      });
      vm.addTo(group);
    }
  }, [communePins, focusCommune, focusVillage, focusProvince, stations, layer, lang]);

  // 4. HTML5 Canvas animated wind particles + smooth interpolated heatmap overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    const map = mapRef.current;
    if (!canvas || !map) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type Particle = { x: number; y: number; age: number; maxAge: number };
    let particles: Particle[] = [];
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: 240 }, () => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        age: Math.floor(Math.random() * 70),
        maxAge: 55 + Math.floor(Math.random() * 45),
      }));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawHeatmap = (w: number, h: number, projected: Array<{ x: number; y: number; val: number | null }>) => {
      const curLayer = stateRef.current.layer;
      if (curLayer === 'radar' || curLayer === 'satellite') return;
      for (const p of projected) {
        if (p.val === null) continue;
        const [r, g, b] = colorForValue(curLayer, p.val);
        const radius = Math.max(68, Math.min(130, w * 0.14));
        const grad = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, radius);
        grad.addColorStop(0, `rgba(${r},${g},${b},0.34)`);
        grad.addColorStop(0.6, `rgba(${r},${g},${b},0.16)`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const { stations: sts, layer: curLayer, windSpeed: speedMode } = stateRef.current;

      const projected = sts.map((st) => {
        const pt = map.latLngToContainerPoint([st.lat, st.lng]);
        const vec = windVector(st.reading?.windDir, st.reading?.windKmh);
        return {
          x: pt.x,
          y: pt.y,
          val: metricValue(curLayer, st.reading),
          vec,
        };
      });

      // Slight fade for glowing wind trails
      ctx.clearRect(0, 0, w, h);
      drawHeatmap(w, h, projected);

      if (speedMode !== 'off' && projected.some((st) => st.vec)) {
        const speedMul = speedMode === 'fast' ? 1.85 : 1.0;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';

        for (const p of particles) {
          // Inverse-distance weighted wind vector from nearby Cambodia provinces
          let sumW = 0;
          let vx = 0;
          let vy = 0;
          for (const st of projected) {
            if (!st.vec) continue;
            const dx = p.x - st.x;
            const dy = p.y - st.y;
            const d2 = dx * dx + dy * dy + 1800;
            const weight = 1 / d2;
            sumW += weight;
            vx += st.vec.vx * weight;
            vy += st.vec.vy * weight;
          }
          const ux = (vx / sumW) * speedMul;
          const uy = (vy / sumW) * speedMul;
          const nx = p.x + ux * 2.2;
          const ny = p.y + uy * 2.2;

          const lifeAlpha = Math.sin((p.age / p.maxAge) * Math.PI);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(lifeAlpha * 0.72).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(p.x - ux * 5.5, p.y - uy * 5.5);
          ctx.lineTo(nx, ny);
          ctx.stroke();

          p.x = nx;
          p.y = ny;
          p.age++;
          if (p.age >= p.maxAge || p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10) {
            p.x = Math.random() * w;
            p.y = Math.random() * h;
            p.age = 0;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mapElRef} className="h-full w-full" />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[320] h-full w-full"
      />
    </div>
  );
}
