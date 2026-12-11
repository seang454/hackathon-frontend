import type { Level } from '@/types/domain';

export interface LevelInfo {
  rank: number;
  en: string;
  kh: string;
  /** Solid colour (badges, map fill). */
  color: string;
  /** Pale background (banner, cards). */
  tint: string;
  /** Text colour on the solid colour. */
  ink: string;
  /** CAP severity. */
  severity: 'Unknown' | 'Minor' | 'Moderate' | 'Severe';
}

export const LEVELS: Record<Level, LevelInfo> = {
  green: { rank: 0, en: 'No warning', kh: 'គ្មានការព្រមាន', color: '#2e8b57', tint: '#E5F2EA', ink: '#ffffff', severity: 'Unknown' },
  yellow: { rank: 1, en: 'Be aware', kh: 'ប្រុងប្រយ័ត្ន', color: '#e9ad00', tint: '#FCF2D2', ink: '#1d1600', severity: 'Minor' },
  orange: { rank: 2, en: 'Be prepared', kh: 'ត្រៀមខ្លួន', color: '#e8730c', tint: '#FCE9DA', ink: '#ffffff', severity: 'Moderate' },
  red: { rank: 3, en: 'Take action', kh: 'ចាត់វិធានការភ្លាម', color: '#d62839', tint: '#FAE1E4', ink: '#ffffff', severity: 'Severe' },
};

export const LEVEL_ORDER: Level[] = ['green', 'yellow', 'orange', 'red'];
