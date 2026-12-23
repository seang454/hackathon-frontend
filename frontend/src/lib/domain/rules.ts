import type { ForecastDay, Reading } from '@/types/api';
import type { Alert, AlertType, Bilingual, Lang, Level } from '@/types/domain';
import { capitalise, DAY_WORDS, toKhmerDigits } from '@/lib/i18n/translate';
import { LEVELS } from './levels';

// Draft thresholds, to be agreed with the Department of Meteorology.
export const THRESHOLDS = {
  forecastRainMm: [20, 35, 50],
  rainChanceYellow: 70,
  forecastMaxTempC: [36, 38, 40],
  gustKmh: [40, 60, 80],
  heatIndexC: [38, 41, 54],
  rainNowMm: [10, 20, 30],
  pm25: [35.5, 55.5, 150.5],
  uv: [8, 11, 99],
} as const;

const levelFor = (v: number, [a, b, c]: readonly number[]): Level => (v >= c ? 'red' : v >= b ? 'orange' : v >= a ? 'yellow' : 'green');

/** Warnings from the current province reading. */
export function nowAlerts(n: Reading | null | undefined): Alert[] {
  if (!n) return [];
  const out: Alert[] = [];
  const add = (type: AlertType, level: Level, value: number) => {
    if (level !== 'green') out.push({ type, level, value, day: -1 });
  };
  add('heat', levelFor(n.heatIndexC, THRESHOLDS.heatIndexC), n.heatIndexC);
  add('wind', levelFor(n.gustKmh, THRESHOLDS.gustKmh), n.gustKmh);
  add('rain', levelFor(n.rainMm, THRESHOLDS.rainNowMm), n.rainMm);
  if (n.pm25 != null) add('air', levelFor(n.pm25, THRESHOLDS.pm25), n.pm25);
  if (n.uv != null) add('uv', levelFor(n.uv, THRESHOLDS.uv), n.uv);
  return out;
}

/** Warnings from the 3-day commune forecast. */
export function forecastAlerts(days: ForecastDay[] | null | undefined): Alert[] {
  const out: Alert[] = [];
  (days ?? []).forEach((d, i) => {
    const r = levelFor(d.rainMm, THRESHOLDS.forecastRainMm);
    if (r !== 'green') out.push({ type: 'rain', level: r, value: d.rainMm, day: i });
    else if (d.rainChance >= THRESHOLDS.rainChanceYellow) out.push({ type: 'chance', level: 'yellow', value: d.rainChance, day: i });
    const h = levelFor(d.maxTempC, THRESHOLDS.forecastMaxTempC);
    if (h !== 'green') out.push({ type: 'heat', level: h, value: d.maxTempC, day: i });
    const w = levelFor(d.maxGustKmh, THRESHOLDS.gustKmh);
    if (w !== 'green') out.push({ type: 'wind', level: w, value: d.maxGustKmh, day: i });
  });
  return out;
}

/** Most severe first, then soonest. */
export const sortAlerts = (a: Alert[]) => a.slice().sort((x, y) => LEVELS[y.level].rank - LEVELS[x.level].rank || x.day - y.day);
export const topAlert = (a: Alert[]): Alert | undefined => sortAlerts(a)[0];
export const levelOf = (a: Alert[]): Level => topAlert(a)?.level ?? 'green';

export const ALERT_TITLE: Record<AlertType, Bilingual> = {
  rain: { en: 'Heavy rain', kh: 'ភ្លៀងធ្លាក់ខ្លាំង' },
  chance: { en: 'Rain likely', kh: 'ទំនងជាមានភ្លៀង' },
  heat: { en: 'Extreme heat', kh: 'កម្ដៅខ្លាំង' },
  wind: { en: 'Strong wind', kh: 'ខ្យល់បក់ខ្លាំង' },
  air: { en: 'Unhealthy air', kh: 'គុណភាពខ្យល់មិនល្អ' },
  uv: { en: 'Very high UV', kh: 'កាំរស្មី UV ខ្លាំង' },
};

/** Plain-language warning sentence. */
export function alertMessage(a: Alert, lang: Lang): string {
  const d =
    a.day < 0
      ? lang === 'kh'
        ? 'ពេលនេះ'
        : 'right now'
      : a.day < DAY_WORDS[lang].length
        ? DAY_WORDS[lang][a.day]
        : lang === 'kh'
          ? `${toKhmerDigits(a.day)} ថ្ងៃទៀត`
          : `in ${a.day} days`;
  const rounded = Math.round(a.value * 10) / 10;
  const v = lang === 'kh' ? toKhmerDigits(rounded) : String(rounded);
  if (lang === 'kh') {
    return {
      rain: `${d} អាចមានភ្លៀងធ្លាក់ខ្លាំង ប្រហែល ${v} មីលីម៉ែត្រ។ សូមជៀសវាងផ្លូវទាប និងកន្លែងងាយលិចទឹក។`,
      chance: `${d} មានឱកាសភ្លៀងដល់ ${v}%។ សូមគ្របស្រូវ ឬទំនិញដែលកំពុងហាលឲ្យបានល្អ។`,
      heat: `${d} កម្ដៅអាចឡើងដល់ ${v}°C។ សូមផឹកទឹកឲ្យបានច្រើន និងជៀសវាងធ្វើការនៅកណ្ដាលថ្ងៃ។`,
      wind: `${d} អាចមានខ្យល់កន្ត្រាក់ខ្លាំង រហូតដល់ ${v} គ.ម/ម៉ោង។ សូមចងដំបូលផ្ទះ និងទុកដាក់របស់របរឲ្យបានរឹងមាំ។`,
      air: `ពេលនេះ គុណភាពខ្យល់មិនល្អ (PM2.5 ${v} µg/m³)។ កុមារ និងមនុស្សចាស់គួរនៅក្នុងផ្ទះ ហើយពាក់ម៉ាស់ពេលចេញក្រៅ។`,
      uv: `ពេលនេះ កាំរស្មី UV ខ្លាំង (កម្រិត ${v})។ សូមពាក់មួក និងអាវដៃវែង ពេលនៅក្រៅផ្ទះ។`,
    }[a.type];
  }
  return {
    rain: `Heavy rain of about ${v} mm is possible ${d}. Avoid low roads and places that flood easily.`,
    chance: `${capitalise(d)}, the chance of rain is ${v}%. Cover any rice or goods you are drying.`,
    heat: `Temperatures may reach ${v}°C ${d}. Drink plenty of water and avoid working in the midday sun.`,
    wind: `Gusts of up to ${v} km/h are possible ${d}. Tie down roofs and secure loose things.`,
    air: `Air quality is unhealthy right now (PM2.5 ${v} µg/m³). Children and older people should stay indoors and wear a mask outside.`,
    uv: `UV is very high right now (index ${v}). Wear a hat and long sleeves outdoors.`,
  }[a.type];
}

export const noWarningMessage = (lang: Lang) =>
  lang === 'kh' ? 'ក្នុងរយៈពេល ៧ ថ្ងៃខាងមុខ មិនមានការព្រមានអាកាសធាតុទេ។' : 'No weather warnings for the next 7 days.';
