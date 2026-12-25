import type { T } from '@/lib/i18n/translate';

const DAY = 86_400_000;
const cambodiaDay = (ms: number) => Math.floor((ms + 7 * 3_600_000) / DAY);

/** DataEF times have no zone; they are Cambodia time (UTC+7). Returns null when the time is missing or unreadable. */
export function parseReadingTime(s: string | null | undefined): number | null {
  const m = String(s ?? '').match(/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/);
  const ms = m ? Date.parse(`${m[1]}T${m[2]}:00+07:00`) : NaN;
  return Number.isNaN(ms) ? null : ms;
}

/** "4 days old" in calendar days, or minutes and hours on the same day. Never "now" or "live". */
export function ageText(updated: string | null | undefined, now: number, t: T): string {
  const ms = parseReadingTime(updated);
  if (ms === null) return t.L('Age unknown', 'មិនដឹងថាចាស់ប៉ុន្មានថ្ងៃ');
  const days = cambodiaDay(now) - cambodiaDay(ms);
  if (days >= 1) return t.L(days === 1 ? '1 day old' : `${days} days old`, `ចាស់ ${t.digits(days)} ថ្ងៃហើយ`);
  const min = Math.max(1, Math.floor((now - ms) / 60_000));
  if (min < 60) return t.L(min === 1 ? '1 minute old' : `${min} minutes old`, `ចាស់ ${t.digits(min)} នាទីហើយ`);
  const h = Math.floor(min / 60);
  return t.L(h === 1 ? '1 hour old' : `${h} hours old`, `ចាស់ ${t.digits(h)} ម៉ោងហើយ`);
}
