import type { Province, ProvinceForecast, Reading } from '@/types/api';
import type { Level } from '@/types/domain';
import { forecastLevel, levelRank, readingLevel } from '@/lib/domain/areaLevel';
import type { T } from '@/lib/i18n/translate';

export type SortKey = 'forecast' | 'reading' | 'name' | 'temp' | 'rain' | 'gust' | 'pm25';
export interface Sort {
  key: SortKey;
  desc: boolean;
}
export interface Row {
  province: Province;
  reading: Reading | undefined;
  /** Most serious sample level in the next 3 days. Null means missing. */
  forecast: Level | null;
  /** Level of the saved reading. Null means missing. */
  last: Level | null;
}

export function buildRows(provinces: Province[], forecasts: Record<string, ProvinceForecast> | undefined, readings: Record<string, Reading> | undefined): Row[] {
  return provinces.map((province) => {
    const reading = readings?.[province.code];
    return { province, reading, forecast: forecastLevel(forecasts?.[province.code]?.worst, 'all'), last: readingLevel(reading) };
  });
}

const number = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Missing numbers always go last. Ties fall back to the name, so the order never jumps around. */
export function sortRows(rows: Row[], { key, desc }: Sort, t: T): Row[] {
  const name = (a: Row, b: Row) => t.pick(a.province).localeCompare(t.pick(b.province), t.kh ? 'km' : 'en');
  const value = (r: Row): number | null =>
    key === 'forecast' ? levelRank(r.forecast)
    : key === 'reading' ? levelRank(r.last)
    : key === 'temp' ? number(r.reading?.tempC)
    : key === 'rain' ? number(r.reading?.rainMm)
    : key === 'gust' ? number(r.reading?.gustKmh)
    : number(r.reading?.pm25);
  return rows.slice().sort((a, b) => {
    if (key === 'name') return desc ? -name(a, b) : name(a, b);
    const x = value(a);
    const y = value(b);
    if (x === null || y === null) return x === y ? name(a, b) : x === null ? 1 : -1;
    return (desc ? y - x : x - y) || name(a, b);
  });
}
