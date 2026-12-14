import type { SkyWeather } from '@/lib/domain/condition';

export type SkyTime = 'day' | 'dusk' | 'night';
/** `unknown` is a plain sky for when there is no forecast: no sun, no rain. */
export interface Scene {
  weather: SkyWeather | 'unknown';
  time: SkyTime;
}

/** Cambodia clock time, whatever the device's time zone is. */
export function skyTimeAt(now: number): SkyTime {
  const minutes = Math.floor(now / 60_000 + 7 * 60) % 1440;
  if (minutes < 330 || minutes >= 1110) return 'night'; // before 05:30, from 18:30
  if (minutes < 405 || minutes >= 1035) return 'dusk'; // 05:30-06:45, 17:15-18:30
  return 'day';
}

/** Design review only: ?sky=rain&time=night. Off in production unless NEXT_PUBLIC_SKY_PREVIEW=1. */
export function previewScene(search: string): Partial<Scene> {
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SKY_PREVIEW !== '1') return {};
  const q = new URLSearchParams(search);
  const out: Partial<Scene> = {};
  const sky = q.get('sky');
  const time = q.get('time');
  if (sky === 'sun' || sky === 'cloud' || sky === 'rain' || sky === 'storm') out.weather = sky;
  if (time === 'day' || time === 'dusk' || time === 'night') out.time = time;
  return out;
}
