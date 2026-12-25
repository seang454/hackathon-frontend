'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { ageText } from '@/lib/domain/age';
import { LoadingLines, MissingNote } from '@/components/ui/SolidCard';
import type { WeatherState } from '@/providers/WeatherProvider';

/** V3 Last saved readings card with soft rounded 2-column metric tiles and plain-language hints. */
export function V3SavedReadingsCard({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { reading: r, readingsLoading, readings, commune, now } = home;
  const province = commune ? t.pick(commune.province) : '';
  const missing = t.L('Missing', 'គ្មានទិន្នន័យ');
  const val = (v: number | null | undefined, unit: string, dec = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? `${t.num(v, dec)}${unit}` : missing;

  // Determine current Cambodia hour (UTC+7) so UV shows accurate Night + Daytime peak context
  const cambodiaHour = now !== null ? new Date(now + 25200000).getUTCHours() : 12;
  const isNight = cambodiaHour < 6 || cambodiaHour >= 18;

  const uvInfo = (uv: number | null | undefined): { value: string; hint?: string; tone?: 'ok' | 'warn' | 'high' } => {
    if (typeof uv !== 'number' || !Number.isFinite(uv)) return { value: missing };
    const rounded = Math.round(uv);
    const level =
      rounded <= 2
        ? { label: t.L('Low', 'ទាប'), tip: t.L('Safe outdoors', 'សុវត្ថិភាព'), tone: 'ok' as const }
        : rounded <= 5
          ? { label: t.L('Moderate', 'មធ្យម'), tip: t.L('Hat at midday', 'ពាក់មួកពេលថ្ងៃត្រង់'), tone: 'ok' as const }
          : rounded <= 7
            ? { label: t.L('High', 'ខ្ពស់'), tip: t.L('Wear hat & shade', 'ពាក់មួក និងរកម្លប់'), tone: 'warn' as const }
            : rounded <= 10
              ? { label: t.L('Very high', 'ខ្ពស់ខ្លាំង'), tip: t.L('Avoid midday sun', 'ជៀសវាងកម្ដៅថ្ងៃត្រង់'), tone: 'high' as const }
              : { label: t.L('Extreme', 'គ្រោះថ្នាក់ខ្លាំង'), tip: t.L('Stay indoors', 'គួរនៅក្នុងផ្ទះ'), tone: 'high' as const };

    if (isNight) {
      return {
        value: `${t.num(0)} · ${t.L('Night', 'ពេលយប់')}`,
        hint: t.L(`Day peak: ${rounded} (${level.label})`, `ថ្ងៃនេះខ្ពស់បំផុត៖ ${t.num(rounded)} (${level.label})`),
        tone: 'ok',
      };
    }
    return {
      value: `${t.num(rounded)} · ${level.label}`,
      hint: level.tip,
      tone: level.tone,
    };
  };

  const pmInfo = (pm: number | null | undefined): { hint?: string; tone?: 'ok' | 'warn' | 'high' } => {
    if (typeof pm !== 'number' || !Number.isFinite(pm)) return {};
    if (pm <= 12) return { hint: t.L('Good air', 'ខ្យល់ល្អ'), tone: 'ok' };
    if (pm <= 35) return { hint: t.L('Moderate', 'មធ្យម'), tone: 'ok' };
    if (pm <= 55) return { hint: t.L('Sensitive groups', 'ប៉ះពាល់ក្រុមងាយរងគ្រោះ'), tone: 'warn' };
    return { hint: t.L('Unhealthy · wear mask', 'មិនល្អ · គួរពាក់ម៉ាស់'), tone: 'high' };
  };

  const humidityHint = (h: number | null | undefined) => {
    if (typeof h !== 'number' || !Number.isFinite(h)) return undefined;
    if (h < 45) return t.L('Dry air', 'ខ្យល់ស្ងួត');
    if (h <= 75) return t.L('Comfortable', 'សមរម្យ');
    return t.L('Humid', 'សើមខ្លាំង');
  };

  const windHint = (kmh: number | null | undefined, dir?: string) => {
    if (typeof kmh !== 'number' || !Number.isFinite(kmh)) return undefined;
    const feel =
      kmh < 10
        ? t.L('Light breeze', 'ខ្យល់បក់ស្រាល')
        : kmh < 25
          ? t.L('Breezy', 'ខ្យល់បក់ល្មម')
          : t.L('Strong wind', 'ខ្យល់បក់ខ្លាំង');
    return dir ? `${feel} · ${dir}` : feel;
  };

  const uv = uvInfo(r?.uv);
  const pm = pmInfo(r?.pm25);

  return (
    <section
      aria-label={t.L('Province readings', 'ទិន្នន័យខេត្ត')}
      className="glass-card rounded-3xl p-5 text-fg"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[17px] font-medium leading-snug">
          {t.L('Province readings', 'ទិន្នន័យខេត្ត')}
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-well px-2.5 py-1 text-[12px] font-medium text-fg2">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${home.liveConnected ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-sky-600 dark:bg-sky-400'}`} />
          {t.L('Live', 'ផ្ទាល់')}
        </span>
      </div>

      {r ? (
        <>
          <div className="mt-2.5 text-[15px] leading-relaxed">
            <strong className="block font-semibold">{now === null ? ' ' : ageText(r.updated, now, t)}</strong>
            <span className="text-[14px] text-fg2">
              {t.L(`Updated ${t.dateTime(r.updated)}`, `ធ្វើបច្ចុប្បន្នភាព ${t.dateTime(r.updated)}`)}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2">
            <Tile label={t.L('Temperature', 'សីតុណ្ហភាព')} value={val(r.tempC, '°C', 1)} />
            <Tile label={t.L('Feels like', 'អារម្មណ៍កម្ដៅ')} value={val(r.heatIndexC, '°C', 1)} />
            <Tile label={t.L('Rain', 'ភ្លៀង')} value={val(r.rainMm, ` ${t.unit.mm}`, 1)} />
            <Tile label={t.L('Humidity', 'សំណើម')} value={val(r.humidity, '%')} hint={humidityHint(r.humidity)} />
            <Tile label={t.L('Gusts', 'ខ្យល់កន្ត្រាក់')} value={val(r.gustKmh, ` ${t.unit.kmh}`)} />
            <Tile label={t.L('Wind', 'ខ្យល់')} value={val(r.windKmh, ` ${t.unit.kmh}`)} hint={windHint(r.windKmh, r.windDir)} />
            <Tile
              label={t.L('Air quality (PM2.5)', 'គុណភាពខ្យល់ (PM2.5)')}
              value={val(r.pm25, ' µg/m³', 1)}
              hint={pm.hint}
              tone={pm.tone}
            />
            <Tile label={t.L('UV index', 'កាំរស្មី UV')} value={uv.value} hint={uv.hint} tone={uv.tone} />
          </dl>

          <p className="mt-3 text-[13px] leading-relaxed text-fg2">
            {t.L(`One value for all of ${province}, from DataEF (source: WeatherAPI.com).`, `តម្លៃមួយសម្រាប់${province}ទាំងមូល ពី DataEF (ប្រភព៖ WeatherAPI.com)។`)}
          </p>
        </>
      ) : readingsLoading ? (
        <div className="mt-3">
          <LoadingLines label={t.L('Loading the last readings…', 'កំពុងបើកលេខវាស់ចុងក្រោយ…')} />
        </div>
      ) : (
        <div className="mt-3">
          <MissingNote
            text={t.L('The last readings for this province are missing.', 'គ្មានលេខវាស់ចុងក្រោយសម្រាប់ខេត្តនេះទេ។')}
            action={t.L('Try again', 'សាកម្ដងទៀត')}
            onRetry={readings.retry}
          />
        </div>
      )}
    </section>
  );
}

function Tile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'ok' | 'warn' | 'high';
}) {
  const hintColor =
    tone === 'high'
      ? 'text-red-600 dark:text-red-400'
      : tone === 'warn'
        ? 'text-amber-700 dark:text-amber-300'
        : tone === 'ok'
          ? 'text-emerald-700 dark:text-emerald-300'
          : 'text-fg2';

  return (
    <div className="rounded-2xl bg-well px-3.5 py-3">
      <dt className="break-words leading-relaxed text-[13px] text-fg2">{label}</dt>
      <dd className="mt-0.5 break-words leading-relaxed text-[15px] font-medium tabular-nums">{value}</dd>
      {hint && <dd className={`mt-0.5 break-words leading-relaxed text-[12px] font-medium ${hintColor}`}>{hint}</dd>}
    </div>
  );
}
