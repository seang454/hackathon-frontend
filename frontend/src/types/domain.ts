// Types used by the UI and the warning rules (not part of the API contract).

export type Lang = 'kh' | 'en';
export type Level = 'green' | 'yellow' | 'orange' | 'red';
export type AlertType = 'rain' | 'chance' | 'heat' | 'wind' | 'air' | 'uv';
export type Audience = 'farmer' | 'fisher' | 'family' | 'school';
export type MapMode = 'country' | 'province';

/** One triggered warning. `day` is -1 for "right now", else 0..2 for today, tomorrow, the day after. */
export interface Alert {
  type: AlertType;
  level: Exclude<Level, 'green'>;
  value: number;
  day: number;
}

/** Text in both languages; pick with `t.pick()`. */
export interface Bilingual {
  en: string;
  kh: string;
}
