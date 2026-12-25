import type { Reading } from '@/types/api';

export type RadarLayerId =
  | 'temp'
  | 'feels'
  | 'rain'
  | 'radar'
  | 'satellite'
  | 'clouds'
  | 'wind'
  | 'gust'
  | 'pressure'
  | 'thunder'
  | 'humidity'
  | 'waves'
  | 'aqi';

/**
 * The API field behind each layer's province value. `null` means our API has no such measurement:
 * the layer still exists on the Windy map, but no province number may be shown for it.
 */
export const METRIC_FIELD: Record<RadarLayerId, keyof Reading | null> = {
  temp: 'tempC',
  feels: 'feelsLikeC',
  rain: 'rainMm',
  radar: 'rainMm',
  satellite: 'cloud',
  clouds: 'cloud',
  wind: 'windKmh',
  gust: 'gustKmh',
  humidity: 'humidity',
  aqi: 'pm25',
  pressure: null,
  thunder: null,
  waves: null,
};

/**
 * The province whose reading is shown: the selected one, or the user's own when none is selected.
 * Never another province, even when this one has no reading.
 */
export function readingProvince<T extends { code: string }>(provinces: T[], selected: string | null, home: string): T | null {
  const code = selected ?? home;
  return provinces.find((p) => p.code === code) ?? null;
}

/** Our readings cover a whole province, so they always carry the province name, also under a commune or village. */
export function provinceReadingLabel(name: string, lang: 'en' | 'kh'): string {
  return lang === 'kh' ? `ទិន្នន័យខេត្ត៖ ${name}` : `Province reading: ${name}`;
}

export function metricValue(layer: RadarLayerId, r?: Reading): number | null {
  const field = METRIC_FIELD[layer];
  const value = r && field ? r[field] : null;
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function formatLayerMetric(
  layer: RadarLayerId,
  r: Reading | undefined,
  lang: 'en' | 'kh',
): { label: string; value: string } {
  const val = metricValue(layer, r);
  const labels: Record<RadarLayerId, [string, string]> = {
    temp: ['Temperature', 'សីតុណ្ហភាព'],
    feels: ['Feels like', 'អារម្មណ៍សីតុណ្ហភាព'],
    rain: ['Precipitation', 'ទឹកភ្លៀង'],
    radar: ['Rain', 'ទឹកភ្លៀង'],
    satellite: ['Cloud cover', 'គ្របដណ្តប់ពពក'],
    clouds: ['Cloud cover', 'គ្របដណ្តប់ពពក'],
    wind: ['Wind speed', 'ល្បឿនខ្យល់'],
    gust: ['Wind gusts', 'ខ្យល់កន្ត្រាក់'],
    pressure: ['Air pressure', 'សម្ពាធខ្យល់'],
    thunder: ['Thunderstorms', 'ផ្គររន្ទះ'],
    humidity: ['Humidity', 'សំណើម'],
    waves: ['Waves', 'រលកសមុទ្រ'],
    aqi: ['Air quality (PM2.5)', 'គុណភាពខ្យល់ (PM2.5)'],
  };
  const label = lang === 'kh' ? labels[layer][1] : labels[layer][0];
  if (!r || val === null) return { label, value: lang === 'kh' ? 'គ្មានទិន្នន័យ' : 'No data' };
  switch (layer) {
    case 'temp':
    case 'feels':
      return { label, value: `${Math.round(val)}°C` };
    case 'rain':
    case 'radar':
      return { label, value: `${val.toFixed(1)} mm` };
    case 'clouds':
    case 'satellite':
    case 'humidity':
      return { label, value: `${Math.round(val)}%` };
    case 'wind':
      return { label, value: `${Math.round(val)} km/h ${r.windDir || ''}`.trim() };
    case 'gust':
      return { label, value: `${Math.round(val)} km/h` };
    case 'aqi':
      return { label, value: `${Math.round(val)} µg/m³` };
    default:
      return { label, value: `${Math.round(val)}` };
  }
}
