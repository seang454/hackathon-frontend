import type { ForecastDay } from '@/types/api';
import type { Bilingual } from '@/types/domain';

export type SkyWeather = 'sun' | 'cloud' | 'rain' | 'storm';
export type DayIcon = 'sun' | 'hot' | 'cloud' | 'showers' | 'rain' | 'storm';

export interface DayCondition {
  icon: DayIcon;
  sky: SkyWeather;
  label: Bilingual;
}

/** All four forecast numbers are present. The rules must never run on a day with gaps. */
export const isCompleteDay = (d: ForecastDay | null | undefined): d is ForecastDay =>
  !!d && [d.rainMm, d.rainChance, d.maxTempC, d.maxGustKmh].every((v) => typeof v === 'number' && Number.isFinite(v));

/** The forecast has numbers but no description, so the words and icon come from the numbers.
 *  For display only: warning levels still come from rules.ts. */
export function dayCondition(d: ForecastDay): DayCondition {
  if (d.maxGustKmh >= 60 && d.rainMm >= 10) return { icon: 'storm', sky: 'storm', label: { en: 'Storm', kh: 'ព្យុះភ្លៀង' } };
  if (d.rainMm >= 35) return { icon: 'rain', sky: 'rain', label: { en: 'Heavy rain', kh: 'ភ្លៀងខ្លាំង' } };
  if (d.rainMm >= 10 || d.rainChance >= 70) return { icon: 'rain', sky: 'rain', label: { en: 'Rain', kh: 'មានភ្លៀង' } };
  if (d.maxTempC >= 36) return { icon: 'hot', sky: 'sun', label: { en: 'Very hot', kh: 'ក្ដៅខ្លាំង' } };
  if (d.rainMm >= 1 || d.rainChance >= 40) return { icon: 'showers', sky: 'cloud', label: { en: 'Light showers', kh: 'ភ្លៀងតិចៗ' } };
  if (d.rainChance >= 20) return { icon: 'cloud', sky: 'cloud', label: { en: 'Partly cloudy', kh: 'មានពពកខ្លះ' } };
  return { icon: 'sun', sky: 'sun', label: { en: 'Sunny', kh: 'មេឃស្រឡះ' } };
}
