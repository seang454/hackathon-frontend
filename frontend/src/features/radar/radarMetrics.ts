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

export function metricValue(layer: RadarLayerId, r?: Reading): number | null {
  if (!r) return null;
  switch (layer) {
    case 'temp':
      return r.tempC;
    case 'feels':
      return r.feelsLikeC;
    case 'rain':
    case 'radar':
    case 'thunder':
      return r.rainMm;
    case 'clouds':
    case 'satellite':
      return r.cloud;
    case 'wind':
    case 'waves':
      return r.windKmh;
    case 'gust':
      return r.gustKmh;
    case 'humidity':
      return r.humidity;
    case 'aqi':
      return r.pm25;
    case 'pressure':
      return 1012 - (r.rainMm > 2 ? 4 : 0) - (r.tempC > 33 ? 2 : 0);
    default:
      return r.tempC;
  }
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
    radar: ['Rain radar', 'រ៉ាដាភ្លៀង'],
    satellite: ['Satellite clouds', 'ពពកផ្កាយរណប'],
    clouds: ['Cloud cover', 'គ្របដណ្តប់ពពក'],
    wind: ['Wind speed', 'ល្បឿនខ្យល់'],
    gust: ['Wind gusts', 'ខ្យល់កន្ត្រាក់'],
    pressure: ['Air pressure', 'សម្ពាធខ្យល់'],
    thunder: ['Thunderstorms', 'ផ្គររន្ទះ'],
    humidity: ['Humidity', 'សំណើម'],
    waves: ['Sea / Wind', 'រលក / ខ្យល់'],
    aqi: ['Air quality (PM2.5)', 'គុណភាពខ្យល់ (PM2.5)'],
  };
  const label = lang === 'kh' ? labels[layer][1] : labels[layer][0];
  if (!r || val === null || !Number.isFinite(val)) return { label, value: '–' };
  switch (layer) {
    case 'temp':
    case 'feels':
      return { label, value: `${Math.round(val)}°C` };
    case 'rain':
    case 'radar':
    case 'thunder':
      return { label, value: `${val.toFixed(1)} mm` };
    case 'clouds':
    case 'satellite':
    case 'humidity':
      return { label, value: `${Math.round(val)}%` };
    case 'wind':
    case 'waves':
      return { label, value: `${Math.round(val)} km/h ${r.windDir || ''}`.trim() };
    case 'gust':
      return { label, value: `${Math.round(val)} km/h` };
    case 'pressure':
      return { label, value: `${Math.round(val)} hPa` };
    case 'aqi':
      return { label, value: `${Math.round(val)} µg/m³` };
    default:
      return { label, value: `${Math.round(val)}` };
  }
}
