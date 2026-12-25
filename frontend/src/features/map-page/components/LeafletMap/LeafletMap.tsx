'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getJson } from '@/lib/api/client';
import { useLanguage } from '@/providers/LanguageProvider';
import type { CommuneDetail, MapCommune, MapProvince } from '@/types/api';
import type { Level } from '@/types/domain';
import type { Zoom } from '../MapCanvas';

export type LeafletMode = 'street' | 'satellite';

interface GeoFeature {
  type: 'Feature';
  properties?: Record<string, unknown>;
  geometry: {
    type: string;
    coordinates: unknown;
  };
}

interface GeoCollection {
  type: 'FeatureCollection';
  features: GeoFeature[];
}

interface Props {
  mode: LeafletMode;
  provinces: MapProvince[];
  communes: MapCommune[] | undefined;
  provinceLevels: Record<string, Level | null>;
  communeLevels: Record<string, Level | null>;
  zoom: Zoom;
  province: string | null;
  selected: CommuneDetail | undefined;
  userPos?: { lat: number; lng: number; accuracy: number } | null;
  hovered: string | null;
  onProvince: (code: string) => void;
  onCommune: (code: string) => void;
}

const LEVEL_HEX: Record<Level, string> = {
  green: '#2e8b57',
  yellow: '#eab308',
  orange: '#ea7317',
  red: '#d62839',
};

const CAMBODIA_BOUNDS: L.LatLngBoundsExpression = [
  [10.2, 102.3],
  [14.7, 107.65],
];

let cachedGeoPromise: Promise<GeoFeature[]> | null = null;

function fetchProvinceGeo(): Promise<GeoFeature[]> {
  if (!cachedGeoPromise) {
    cachedGeoPromise = getJson<{ features?: GeoFeature[]; data?: { features?: GeoFeature[] } }>('/map/boundaries/province')
      .then((res) => res.features ?? res.data?.features ?? [])
      .catch((err) => {
        cachedGeoPromise = null;
        throw err;
      });
  }
  return cachedGeoPromise;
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

export default function LeafletMap({
  mode,
  provinces,
  communes,
  provinceLevels,
  communeLevels,
  zoom,
  province,
  selected,
  userPos,
  hovered,
  onProvince,
  onCommune,
}: Props) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileGroupRef = useRef<L.LayerGroup | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const communeGroupRef = useRef<L.LayerGroup | null>(null);
  const pinGroupRef = useRef<L.LayerGroup | null>(null);
  const userPosGroupRef = useRef<L.LayerGroup | null>(null);
  const provinceBoundsRef = useRef<Map<string, L.LatLngBounds>>(new Map());
  const callbacksRef = useRef({ onProvince, onCommune, t });
  callbacksRef.current = { onProvince, onCommune, t };

  // 1. Initialize Leaflet map instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [12.5657, 104.991],
      zoom: 7,
      minZoom: 6,
      maxZoom: 17,
      zoomControl: false,
      attributionControl: false,
    });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    tileGroupRef.current = L.layerGroup().addTo(map);
    communeGroupRef.current = L.layerGroup().addTo(map);
    pinGroupRef.current = L.layerGroup().addTo(map);
    userPosGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.fitBounds(CAMBODIA_BOUNDS, { padding: [18, 18] });

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileGroupRef.current = null;
      geoLayerRef.current = null;
      communeGroupRef.current = null;
      pinGroupRef.current = null;
      userPosGroupRef.current = null;
    };
  }, []);

  // 2. Switch Street vs Satellite tile layers
  useEffect(() => {
    const group = tileGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (mode === 'satellite') {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
        attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
      }).addTo(group);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
        opacity: 0.9,
      }).addTo(group);
    } else {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(group);
    }
  }, [mode]);

  // 3. Draw & restyle Cambodia province GeoJSON overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;

    const provinceLookup = new Map(provinces.map((p) => [p.code, p]));

    fetchProvinceGeo()
      .then((features) => {
        if (cancelled || !mapRef.current) return;

        if (geoLayerRef.current) {
          geoLayerRef.current.remove();
          geoLayerRef.current = null;
        }
        provinceBoundsRef.current.clear();

        const collection: GeoCollection = {
          type: 'FeatureCollection',
          features,
        };

        const inside = zoom !== 'country' ? province : null;

        const layer = L.geoJSON(collection as unknown as GeoJSON.GeoJsonObject, {
          style: (feature) => {
            const code = extractProvinceCode(feature?.properties as Record<string, unknown> | undefined);
            const lvl = code ? provinceLevels[code] : null;
            const color = lvl ? LEVEL_HEX[lvl] : '#94a3b8';
            const isHovered = Boolean(code && hovered === code);
            const isFocused = Boolean(code && inside === code);

            if (inside) {
              return {
                color: isFocused ? (mode === 'satellite' ? '#38bdf8' : '#0f5f73') : 'rgba(255,255,255,0.45)',
                weight: isFocused ? 2.6 : 1,
                fillColor: isFocused ? color : '#64748b',
                fillOpacity: isFocused ? (mode === 'satellite' ? 0.14 : 0.18) : 0.05,
              };
            }

            return {
              color: mode === 'satellite' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.9)',
              weight: isHovered ? 2.6 : 1.3,
              fillColor: color,
              fillOpacity: isHovered ? 0.56 : mode === 'satellite' ? 0.28 : 0.36,
            };
          },
          onEachFeature: (feature, featureLayer) => {
            const code = extractProvinceCode(feature.properties as Record<string, unknown> | undefined);
            if (!code) return;

            if ('getBounds' in featureLayer && typeof featureLayer.getBounds === 'function') {
              provinceBoundsRef.current.set(code, (featureLayer as L.Polygon).getBounds());
            }

            const pInfo = provinceLookup.get(code);
            const label = pInfo ? callbacksRef.current.t.pick(pInfo) : code;

            featureLayer.bindTooltip(label, {
              sticky: true,
              direction: 'top',
              className: 'leaflet-weather-tooltip',
            });

            featureLayer.on('click', () => {
              callbacksRef.current.onProvince(code);
            });
          },
        }).addTo(map);

        geoLayerRef.current = layer;

        // Ensure camera matches current zoom target once GeoJSON bounds are available
        if (zoom === 'province' && province) {
          const bounds = provinceBoundsRef.current.get(province);
          if (bounds) map.fitBounds(bounds, { padding: [26, 26], maxZoom: 11, animate: true });
        }
      })
      .catch(() => {
        // GeoJSON overlay is optional; tiles still render cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [provinces, provinceLevels, zoom, province, hovered, mode, t]);

  // 4. Render commune circle markers when zoomed into a province
  useEffect(() => {
    const group = communeGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (zoom === 'country' || !communes?.length) return;

    for (const c of communes) {
      if (typeof c.lat !== 'number' || typeof c.lon !== 'number' || !Number.isFinite(c.lat) || !Number.isFinite(c.lon)) {
        continue;
      }
      const lvl = communeLevels[c.code];
      const isSelected = selected?.code === c.code;
      const isHovered = hovered === c.code;
      const fill = lvl ? LEVEL_HEX[lvl] : '#94a3b8';

      const marker = L.circleMarker([c.lat, c.lon], {
        radius: isSelected ? 8 : isHovered ? 7 : 5,
        color: isSelected ? '#ffffff' : mode === 'satellite' ? '#ffffff' : '#0f172a',
        weight: isSelected ? 2.5 : 1.2,
        fillColor: fill,
        fillOpacity: isSelected ? 0.95 : 0.82,
      });

      marker.bindTooltip(t.pick(c), {
        direction: 'top',
        offset: [0, -6],
      });

      marker.on('click', () => {
        callbacksRef.current.onCommune(c.code);
      });

      marker.addTo(group);
    }
  }, [zoom, communes, communeLevels, selected, hovered, mode, t]);

  // 5. Render selected commune pin label
  useEffect(() => {
    const group = pinGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!selected || !Number.isFinite(selected.lat) || !Number.isFinite(selected.lon)) return;

    const pin = L.circleMarker([selected.lat, selected.lon], {
      radius: 7,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#0f5f73',
      fillOpacity: 1,
    }).addTo(group);

    pin.bindTooltip(t.pick(selected), {
      permanent: true,
      direction: 'right',
      offset: [10, 0],
      className: 'font-semibold text-[12px]',
    });
  }, [selected, t]);

  // 5b. Render live user GPS position blue dot + accuracy ring
  useEffect(() => {
    const group = userPosGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!userPos || !Number.isFinite(userPos.lat) || !Number.isFinite(userPos.lng)) return;

    L.circle([userPos.lat, userPos.lng], {
      radius: Math.min(Math.max(userPos.accuracy || 120, 80), 2500),
      color: '#2563eb',
      weight: 1.5,
      fillColor: '#3b82f6',
      fillOpacity: 0.16,
    }).addTo(group);

    L.circleMarker([userPos.lat, userPos.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindTooltip(t.L('Your current location', 'ទីតាំងបច្ចុប្បន្នរបស់អ្នក'), { direction: 'top', offset: [0, -8] })
      .addTo(group);
  }, [userPos, t]);

  // 6. Smooth camera transitions on zoom / province / selected change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (zoom === 'country') {
      map.flyToBounds(CAMBODIA_BOUNDS, { padding: [18, 18], duration: 0.65 });
    } else if (zoom === 'commune' && selected && Number.isFinite(selected.lat) && Number.isFinite(selected.lon)) {
      map.flyTo([selected.lat, selected.lon], 12, { duration: 0.65 });
    } else if (zoom === 'province' && province) {
      const bounds = provinceBoundsRef.current.get(province);
      if (bounds) {
        map.flyToBounds(bounds, { padding: [26, 26], maxZoom: 11, duration: 0.65 });
      }
    }
  }, [zoom, province, selected]);

  return <div ref={containerRef} className="h-full w-full" aria-label="Interactive Cambodia map" />;
}
