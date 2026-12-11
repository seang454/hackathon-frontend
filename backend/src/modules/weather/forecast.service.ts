import { Injectable } from '@nestjs/common';
import type { ForecastDay, Scenario } from '../../contracts/api.types';

// [rain mm, rain chance %, max temp °C, max gust km/h] for today, tomorrow, the day after.
type Row = [number, number, number, number];
const PATTERNS: Record<'calm' | 'showers' | 'wet' | 'hot', Row[]> = {
  calm: [[0.6, 20, 31.4, 24], [3.2, 35, 31.9, 27], [0, 10, 32.3, 21]],
  showers: [[2.5, 45, 31.2, 22], [12, 75, 31.0, 28], [6, 60, 31.4, 25]],
  wet: [[3, 40, 31, 22], [12, 75, 31, 28], [38, 90, 29, 46]],
  hot: [[0, 10, 35.2, 18], [0, 5, 36.6, 20], [0.4, 15, 36.1, 19]],
};
// The two drills from the Vite prototype (src/lib/data.js SAMPLE).
const DRILLS: Record<'storm' | 'heat', Row[]> = {
  storm: [[68, 95, 29.1, 72], [31, 85, 30.2, 44], [7, 45, 31.5, 26]],
  heat: [[0, 5, 38.6, 18], [0, 5, 40.4, 16], [0.2, 10, 39.1, 20]],
};
const ORDER = ['calm', 'showers', 'wet', 'hot'] as const;

/** Sample 3-day forecasts. Deterministic per commune so the prototype behaves the same on every load.
 *  Later this is where the Open-Meteo call (or the Department of Meteorology feed) goes. */
@Injectable()
export class ForecastService {
  forecast(communeCode: string, scenario: Scenario): ForecastDay[] {
    const n = Number(communeCode);
    const rows = scenario === 'normal' ? PATTERNS[ORDER[n % ORDER.length]] : DRILLS[scenario];
    const jitter = scenario === 'normal' ? frac(n * 0.6180339) : 0.5; // 0..1
    const mmK = 0.95 + 0.1 * jitter;
    const tK = (jitter - 0.5) * 0.6;
    const days = nextDays(3);
    return rows.map(([mm, p, tx, g], i) => ({
      date: days[i],
      rainMm: round1(mm * mmK),
      rainChance: p,
      maxTempC: round1(tx + tK),
      maxGustKmh: Math.round(g),
    }));
  }
}

const frac = (x: number) => x - Math.floor(x);
const round1 = (x: number) => Math.round(x * 10) / 10;

/** Today and the next days as YYYY-MM-DD in Cambodia time. */
function nextDays(count: number): string[] {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit' });
  const base = new Date(fmt.format(new Date()) + 'T00:00:00Z');
  return Array.from({ length: count }, (_, i) => new Date(base.getTime() + i * 86_400_000).toISOString().slice(0, 10));
}
