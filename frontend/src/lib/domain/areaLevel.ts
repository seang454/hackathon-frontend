import type { ForecastDay, Reading } from '@/types/api';
import type { Level } from '@/types/domain';
import { isCompleteDay } from './condition';
import { LEVELS } from './levels';
import { forecastAlerts, levelOf, nowAlerts } from './rules';
import { isCompleteReading } from './warningStatus';

/** Which days to look at: all three, or one of them (0 today, 1 tomorrow, 2 the day after). */
export type DayChoice = 'all' | 0 | 1 | 2;

/** Warning level of an area. `null` means data is missing: never shown as "No warning". */
export function forecastLevel(days: ForecastDay[] | undefined, choice: DayChoice): Level | null {
  if (!days) return null;
  const wanted = choice === 'all' ? [days[0], days[1], days[2]] : [days[choice]];
  const level = levelOf(forecastAlerts(wanted.filter(isCompleteDay)));
  return level === 'green' && !wanted.every(isCompleteDay) ? null : level;
}

export function readingLevel(r: Reading | undefined): Level | null {
  const level = levelOf(nowAlerts(r));
  return level === 'green' && !isCompleteReading(r) ? null : level;
}

/** Most serious first; missing data after the warnings but before "No warning", because it needs attention. */
export const levelRank = (l: Level | null) => (l === null ? 0.5 : LEVELS[l].rank);

export type LevelCounts = Record<Level | 'none', number>;
export function countLevels(levels: (Level | null)[]): LevelCounts {
  const c: LevelCounts = { green: 0, yellow: 0, orange: 0, red: 0, none: 0 };
  for (const l of levels) c[l ?? 'none']++;
  return c;
}
