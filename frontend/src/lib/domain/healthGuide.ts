import type { Reading } from '@/types/api';
import type { Bilingual } from '@/types/domain';

export type Tone = 'none' | 'green' | 'yellow' | 'orange' | 'red';
export interface Rating {
  tone: Tone;
  label: Bilingual;
  /** What to do. Left out when nothing is needed. */
  tip?: Bilingual;
}

const UNKNOWN: Rating = { tone: 'none', label: { en: 'Missing', kh: 'គ្មានទិន្នន័យ' } };
const known = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** By the "feels like" temperature. */
export function heatRating(feelsLikeC: number | null | undefined): Rating {
  if (!known(feelsLikeC)) return UNKNOWN;
  if (feelsLikeC >= 38) {
    return { tone: 'red', label: { en: 'Very hot', kh: 'ក្ដៅខ្លាំង' }, tip: { en: 'Avoid hard work outdoors from 11:00 to 15:00, and drink often.', kh: 'សូមជៀសវាងការងារធ្ងន់ក្រៅផ្ទះពីម៉ោង ១១:០០ ដល់ ១៥:០០ ហើយផឹកទឹកញឹកញាប់។' } };
  }
  if (feelsLikeC >= 34) {
    return { tone: 'yellow', label: { en: 'Hot', kh: 'ក្ដៅ' }, tip: { en: 'Rest in the shade and drink plenty of water.', kh: 'សូមសម្រាកក្នុងម្លប់ និងផឹកទឹកឱ្យបានគ្រប់គ្រាន់។' } };
  }
  return { tone: 'green', label: { en: 'Normal', kh: 'ធម្មតា' } };
}

/** The usual groups of the UV index. */
export function uvRating(uv: number | null | undefined): Rating {
  if (!known(uv)) return UNKNOWN;
  const index = Math.round(uv);
  if (index <= 2) return { tone: 'green', label: { en: 'Low', kh: 'ទាប' } };
  if (index <= 5) return { tone: 'green', label: { en: 'Moderate', kh: 'មធ្យម' }, tip: { en: 'Wear a hat', kh: 'ពាក់មួក' } };
  if (index <= 7) return { tone: 'yellow', label: { en: 'High', kh: 'ខ្ពស់' }, tip: { en: 'Wear a hat and find shade', kh: 'ពាក់មួក និងរកម្លប់' } };
  const tip = { en: 'Avoid the midday sun', kh: 'ជៀសវាងកម្ដៅថ្ងៃត្រង់' };
  return index <= 10 ? { tone: 'red', label: { en: 'Very high', kh: 'ខ្ពស់ខ្លាំង' }, tip } : { tone: 'red', label: { en: 'Extreme', kh: 'ខ្ពស់បំផុត' }, tip };
}

/** UV is measured less often than the other values. Its own time matters near sunset, when it falls fast. */
export function uvTime(r: Reading): string | null {
  if (!r.uvUpdated || !known(r.uv)) return null;
  return Date.parse(r.updated) - Date.parse(r.uvUpdated) >= 20 * 60_000 ? r.uvUpdated.slice(11, 16) : null;
}
