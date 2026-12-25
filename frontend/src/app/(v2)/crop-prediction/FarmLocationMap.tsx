'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getJson } from '@/lib/api/client';

export interface FarmCommunePin {
  code: string;
  en: string;
  kh: string;
  lat: number;
  lon: number;
}

export interface FarmVillagePin {
  code: string;
  nameEn: string;
  nameKh: string;
  lat: number;
  lng: number;
}

interface Props {
  lang: 'en' | 'kh';
  focusProvince: string | null;
  communePins: FarmCommunePin[];
  focusCommune: FarmCommunePin | null;
  focusVillage: FarmVillagePin | null;
  onSelectProvince: (code: string) => void;
  onSelectCommune: (commune: FarmCommunePin) => void;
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

export default function FarmLocationMap({
  lang,
  focusProvince,
  communePins,
  focusCommune,
  focusVillage,
  onSelectProvince,
  onSelectCommune,
}: Props) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseGroupRef = useRef<L.LayerGroup | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const pinGroupRef = useRef<L.LayerGroup | null>(null);
  const provinceBoundsRef = useRef<Map<string, L.LatLngBounds>>(new Map());
  const [tileMode, setTileMode] = useState<'satellite' | 'street'>('satellite');

  const cbRef = useRef({ onSelectProvince, onSelectCommune });
  cbRef.current = { onSelectProvince, onSelectCommune };

  // 1. Initialize Leaflet map once
  useEffect(() => {
    const el = mapElRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [12.565, 104.991],
      zoom: 7,
      minZoom: 6,
      maxZoom: 16,
      zoomControl: false,
      // The wheel scrolls the page. The + and - buttons zoom.
      scrollWheelZoom: false,
      // Keeps Cambodia in reach: the map cannot be dragged off to another country or the sea.
      maxBounds: [
        [8, 99.5],
        [17, 110.5],
      ],
      maxBoundsViscosity: 1,
      attributionControl: false,
    });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);
    baseGroupRef.current = L.layerGroup().addTo(map);
    pinGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.fitBounds(
      [
        [10.2, 102.3],
        [14.7, 107.65],
      ],
      { padding: [18, 18] },
    );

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
              color: '#34d399',
              weight: 1.5,
              opacity: 0.9,
              fillColor: '#10b981',
              fillOpacity: 0.12,
            },
            onEachFeature: (feature, featureLayer) => {
              const code = extractProvinceCode(feature.properties as Record<string, unknown> | undefined);
              if (!code) return;
              if ('getBounds' in featureLayer && typeof featureLayer.getBounds === 'function') {
                provinceBoundsRef.current.set(code, (featureLayer as L.Polygon).getBounds());
              }
              featureLayer.on('click', () => cbRef.current.onSelectProvince(code));
            },
          },
        ).addTo(mapRef.current);
        geoLayerRef.current = geo;
      })
      .catch(() => {
        /* GeoJSON overlay optional */
      });

    const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    ro.observe(el);

    return () => {
      cancelled = true;
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      baseGroupRef.current = null;
      geoLayerRef.current = null;
      pinGroupRef.current = null;
    };
  }, []);

  // 2. Sync base tile layer (Satellite vs Street)
  useEffect(() => {
    const group = baseGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (tileMode === 'satellite') {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
        attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
      }).addTo(group);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
        opacity: 0.85,
      }).addTo(group);
    } else {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(group);
    }
  }, [tileMode]);

  // 3. Highlight focused province & fly smoothly down to Province -> Commune -> Village
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.setStyle((feature) => {
        const code = extractProvinceCode(feature?.properties as Record<string, unknown> | undefined);
        const isFocused = Boolean(focusProvince && code === focusProvince);
        return {
          color: isFocused ? '#facc15' : '#34d399',
          weight: isFocused ? 2.8 : 1.4,
          opacity: isFocused ? 1 : focusProvince ? 0.55 : 0.88,
          fillColor: isFocused ? '#facc15' : '#10b981',
          fillOpacity: isFocused ? 0.18 : 0.08,
        };
      });
    }

    if (focusVillage && Number.isFinite(focusVillage.lat) && Number.isFinite(focusVillage.lng)) {
      map.flyTo([focusVillage.lat, focusVillage.lng], 14, { duration: 0.65 });
    } else if (focusCommune && Number.isFinite(focusCommune.lat) && Number.isFinite(focusCommune.lon)) {
      map.flyTo([focusCommune.lat, focusCommune.lon], 12, { duration: 0.65 });
    } else if (focusProvince) {
      const b = provinceBoundsRef.current.get(focusProvince);
      if (b) map.flyToBounds(b, { padding: [28, 28], maxZoom: 10, duration: 0.65 });
    } else {
      map.flyToBounds(
        [
          [10.2, 102.3],
          [14.7, 107.65],
        ],
        { padding: [18, 18], duration: 0.65 },
      );
    }
  }, [focusProvince, focusCommune, focusVillage]);

  // 4. Render clickable commune pins & selected village pin
  useEffect(() => {
    const group = pinGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const c of communePins) {
      if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) continue;
      const isSelected = focusCommune?.code === c.code;
      const m = L.circleMarker([c.lat, c.lon], {
        radius: isSelected ? 8 : 5.5,
        color: '#ffffff',
        weight: isSelected ? 2.5 : 1.4,
        fillColor: isSelected ? '#f59e0b' : '#0ea5e9',
        fillOpacity: 0.92,
      });
      m.bindTooltip(lang === 'kh' ? c.kh : c.en, {
        permanent: isSelected && !focusVillage,
        direction: 'top',
        offset: [0, -8],
      });
      m.on('click', () => cbRef.current.onSelectCommune(c));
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
      vm.bindTooltip(
        `<strong style="font-weight:600;">${lang === 'kh' ? focusVillage.nameKh : focusVillage.nameEn}</strong><br/><span style="font-size:11px;color:#475569;">${focusVillage.lat.toFixed(4)}°N, ${focusVillage.lng.toFixed(4)}°E</span>`,
        {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
        },
      );
      vm.addTo(group);
    }
  }, [communePins, focusCommune, focusVillage, lang]);

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-2xl bg-[#0b1926] sm:h-[430px]">
      <div ref={mapElRef} className="h-full w-full" />
      <div className="absolute bottom-3 left-3 z-[450] inline-flex rounded-full border border-white/20 bg-[#0f172a]/80 p-1 text-[12px] font-semibold text-white shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setTileMode('satellite')}
          className={`rounded-full px-3 py-1 transition ${
            tileMode === 'satellite' ? 'bg-accent text-on-accent' : 'text-white/80 hover:text-white'
          }`}
        >
          {lang === 'kh' ? 'ផ្កាយរណប' : 'Satellite'}
        </button>
        <button
          type="button"
          onClick={() => setTileMode('street')}
          className={`rounded-full px-3 py-1 transition ${
            tileMode === 'street' ? 'bg-accent text-on-accent' : 'text-white/80 hover:text-white'
          }`}
        >
          {lang === 'kh' ? 'ផែនទីផ្លូវ' : 'Map'}
        </button>
      </div>
    </div>
  );
}
