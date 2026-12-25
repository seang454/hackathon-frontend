// Copy of backend/src/contracts/api.types.ts. Keep the two in step when the API changes.

/** Where a value comes from. `reference` = official lists and boundaries, `snapshot` = a saved DataEF reading,
 *  `sample` = invented numbers for the prototype. Nothing here is live. */
export type Source = 'reference' | 'snapshot' | 'sample';

export interface Meta {
  source: Source;
  /** ISO date-time the data describes (snapshot time, or when the sample was generated). */
  asOf: string;
  note?: string;
  drill?: boolean;
}

export interface Envelope<T> {
  data: T;
  meta: Meta;
}

export interface Name {
  kh: string;
  en: string;
}

export interface Province extends Name {
  code: string; // 2 digits
  population: number | null; // NIS 2024
  communeCount: number;
}

export interface District extends Name {
  code: string; // 4 digits
  provinceCode: string;
}

export interface Commune extends Name {
  code: string; // 6 digits
  districtCode: string;
  provinceCode: string;
  lat: number;
  lon: number;
  /** Position on the 1000 x 835 map canvas. */
  x: number;
  y: number;
  /** true for newer communes with no boundary shape; their point is approximate. */
  approximate: boolean;
}

export interface CommuneDetail extends Commune {
  district: Name;
  province: Name;
}

export interface MapProvince extends Name {
  code: string;
  path: string;
}

export interface ProvinceMap {
  width: number;
  height: number;
  projection?: { west: number; north: number; xScale: number; yScale: number };
  provinces: MapProvince[];
}

export interface MapCommune extends Name {
  code: string;
  path: string | null;
  x: number;
  y: number;
  lat?: number;
  lon?: number;
  approximate: boolean;
}

/** One province's current conditions (DataEF real-time API fields, short names). */
export interface Reading {
  tempC: number;
  feelsLikeC: number;
  heatIndexC: number;
  rainMm: number;
  humidity: number;
  windKmh: number;
  gustKmh: number;
  windDir: string;
  cloud: number;
  condition: string;
  updated: string;
  pm25: number | null;
  pm10: number | null;
  usEpaIndex: number | null;
  uv: number | null;
  /** The time of the UV index, if the source gives one. */
  uvUpdated: string | null;
}

export type Scenario = 'normal' | 'storm' | 'heat';

export interface HourlyPoint {
  time: string; // HH:MM (e.g. "06:00")
  tempC: number;
  rainChance: number;
  rainMm: number;
  weatherCode: number | null;
}

export interface ForecastDay {
  date: string; // YYYY-MM-DD
  rainMm: number;
  rainChance: number; // %
  maxTempC: number;
  minTempC?: number;
  maxGustKmh: number;
  hourly?: HourlyPoint[];
}

/** Worst sample values across a province's communes, one entry per day. */
export interface ProvinceForecast {
  communes: number;
  worst: ForecastDay[];
}

export interface DataSourceLink {
  label: string;
  url: string;
  licence?: string;
}

export interface DataCheckItem {
  kind: 'ok' | 'warn' | 'info';
  title: Name;
  detail: Name;
}
