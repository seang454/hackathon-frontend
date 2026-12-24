import type { ForecastDay, Reading } from '@/types/api';
import type { Alert } from '@/types/domain';
import type { T } from '@/lib/i18n/translate';
import { isCompleteDay } from './condition';
import { alertMessage, forecastAlerts, nowAlerts, sortAlerts } from './rules';

export type WarningStatus =
  | { kind: 'loading' }
  /** The check could not run. The page must say so and must not show "No warning". */
  | { kind: 'missing'; forecast: boolean; readings: boolean }
  /** At least one warning. `incomplete` means there could be more. */
  | { kind: 'warning'; alerts: Alert[]; incomplete: boolean }
  /** Every input was present and nothing passed a threshold. */
  | { kind: 'clear' };

const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
export const isCompleteReading = (r: Reading | null | undefined): r is Reading =>
  !!r && num(r.heatIndexC) && num(r.gustKmh) && num(r.uv);

interface Input {
  days: ForecastDay[] | undefined;
  forecastLoading: boolean;
  reading: Reading | undefined;
  readingsLoading: boolean;
}

/** Same rules and levels as version 1. This only decides whether there was enough data to trust the answer. */
export function warningStatus({ days, forecastLoading, reading, readingsLoading }: Input): WarningStatus {
  if ((!days && forecastLoading) || (!reading && readingsLoading)) return { kind: 'loading' };
  const forecastOk = !!days && days.length >= 3 && days.slice(0, 3).every(isCompleteDay);
  const readingOk = isCompleteReading(reading);
  // Keep day positions: forecastAlerts uses the index as the day number.
  const usable = (days ?? []).map((d): ForecastDay => (isCompleteDay(d) ? d : { date: '', rainMm: 0, rainChance: 0, maxTempC: 0, maxGustKmh: 0 }));
  const alerts = sortAlerts([...nowAlerts(reading), ...forecastAlerts(usable)]);
  if (alerts.length) return { kind: 'warning', alerts, incomplete: !forecastOk || !readingOk };
  if (!forecastOk || !readingOk) return { kind: 'missing', forecast: !forecastOk, readings: !readingOk };
  return { kind: 'clear' };
}

/** When the warning applies. Saved readings always give their date, never "now". */
export function alertWhen(a: Alert, days: ForecastDay[], readingTime: string | undefined, t: T): string {
  if (a.day < 0) {
    const d = readingTime?.slice(0, 10);
    return d ? t.L(`Last province reading, ${t.date(d)}`, `ទិន្នន័យខេត្តចុងក្រោយ ${t.date(d)}`) : t.L('Last province reading, date unknown', 'ទិន្នន័យខេត្តចុងក្រោយ មិនដឹងថ្ងៃ');
  }
  const day = days[a.day];
  return day ? `${t.dayHeading(a.day, day.date)}${t.L(',', '')} ${t.dayMonth(day.date)}` : t.dayWord(a.day);
}

/** Warning sentence. For saved readings it describes the past, because version 1's wording says "right now". */
export function alertText(a: Alert, t: T): string {
  if (a.day >= 0) return alertMessage(a, t.lang);
  const v = t.digits(Math.round(a.value * 10) / 10);
  const text = {
    heat: [`The heat index was ${v}°C. Drink plenty of water and avoid the midday sun.`, `សន្ទស្សន៍កម្ដៅគឺ ${v}°C។ សូមផឹកទឹកឲ្យបានច្រើន និងជៀសវាងកម្ដៅថ្ងៃត្រង់។`],
    wind: [`Gusts reached ${v} km/h. Tie down roofs and secure loose things.`, `ខ្យល់កន្ត្រាក់ដល់ ${v} គ.ម/ម៉ោង។ សូមចងដំបូល និងទុកដាក់របស់របរឲ្យបានរឹងមាំ។`],
    rain: [`${v} mm of rain was reported. Avoid low roads and places that flood easily.`, `បានរាយការណ៍ភ្លៀង ${v} មីលីម៉ែត្រ។ សូមជៀសវាងផ្លូវទាប និងកន្លែងងាយលិចទឹក។`],
    chance: [`The chance of rain was ${v}%.`, `ឱកាសភ្លៀងគឺ ${v}%។`],
    air: [`PM2.5 was ${v} µg/m³. Children and older people should stay indoors and wear a mask outside.`, `PM2.5 គឺ ${v} µg/m³។ កុមារ និងមនុស្សចាស់គួរនៅក្នុងផ្ទះ ហើយពាក់ម៉ាស់ពេលចេញក្រៅ។`],
    uv: [`The UV index was ${v}. Wear a hat and long sleeves outdoors.`, `កម្រិត UV គឺ ${v}។ សូមពាក់មួក និងអាវដៃវែង ពេលនៅក្រៅផ្ទះ។`],
  }[a.type];
  return t.L(text[0], text[1]);
}
