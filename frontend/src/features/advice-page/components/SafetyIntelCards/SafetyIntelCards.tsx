'use client';
import type { ReactNode } from 'react';
import { SolidCard, LoadingLines } from '@/components/ui/SolidCard';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
import { ageText } from '@/lib/domain/age';
import { heatRating, uvRating, uvTime, type Tone } from '@/lib/domain/healthGuide';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';

interface FloodRisk {
  locationCode: string;
  locationNameEn: string;
  locationNameKh: string;
  currentDischargeM3s: number | null;
  peak7DayDischargeM3s: number | null;
  total7DayRainMm: number | null;
  riskLevel: string;
  adviceEn: string;
  adviceKh: string;
}

interface MarineSafety {
  locationCode: string;
  currentWaveHeightM: number | null;
  maxWaveHeight24hM: number | null;
  safetyStatus: string;
  adviceEn: string;
  adviceKh: string;
}

function levelStyle(level: string | undefined) {
  const up = (level ?? '').toUpperCase();
  // No data is its own neutral state. Green would look like an all-clear.
  if (!up || up.includes('UNKNOWN') || up.includes('UNAVAILABLE')) return { background: 'var(--c-well)', color: 'var(--c-fg2)' };
  if (up.includes('CRITICAL') || up.includes('EXTREME') || up.includes('DANGER') || up.includes('UNSAFE') || up.includes('VERY_HIGH')) {
    return { background: 'var(--lvb-red)', color: 'var(--lvc-red)' };
  }
  if (up.includes('HIGH') || up.includes('ORANGE') || up.includes('WARN')) {
    return { background: 'var(--lvb-orange)', color: 'var(--lvc-orange)' };
  }
  if (up.includes('MOD') || up.includes('CAUTION') || up.includes('YELLOW')) {
    return { background: 'var(--lvb-yellow)', color: 'var(--lvc-yellow)' };
  }
  return { background: 'var(--lvb-green)', color: 'var(--lvc-green)' };
}

const LEVEL_TEXT: Record<string, [string, string]> = {
  UNKNOWN: ['Not enough data', 'ទិន្នន័យមិនគ្រប់គ្រាន់'],
  INLAND_OR_UNAVAILABLE: ['No sea data here', 'គ្មានទិន្នន័យសមុទ្រនៅទីនេះ'],
};

function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  const style = tone === 'none' ? { background: 'var(--c-well)', color: 'var(--c-fg2)' } : { background: `var(--lvb-${tone})`, color: `var(--lvc-${tone})` };
  return <span className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold leading-relaxed" style={style}>{children}</span>;
}

/** Live Flood Risk (GloFAS), Health/UV/PM2.5 Guide, and Coastal Marine Safety cards. */
export function SafetyIntelCards() {
  const { t, lang } = useLanguage();
  const { communeCode, reading, readingsLoading, now } = useWeather();
  const heat = heatRating(reading?.feelsLikeC);
  const uv = uvRating(reading?.uv);
  const uvFrom = reading && uvTime(reading);
  const code = communeCode || '12';
  const levelText = (level: string) => (LEVEL_TEXT[level] ? t.L(...LEVEL_TEXT[level]) : level);

  const flood = useResource(`intel:flood:${code}`, () =>
    getJson<FloodRisk>(`/alerts/flood-risk?code=${encodeURIComponent(code)}`),
  );
  const marine = useResource(`intel:marine:${code}`, () =>
    getJson<MarineSafety>(`/weather/marine?code=${encodeURIComponent(code)}`),
  );

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-5">
      {/* Flood Risk Card */}
      <SolidCard
        title={t.L('River & flood risk', 'ហានិភ័យទឹកជំនន់')}
        note={t.L('Experimental, Open-Meteo GloFAS', 'ពិសោធន៍ Open-Meteo GloFAS')}
      >
        {flood.loading ? (
          <LoadingLines lines={2} height={36} label={t.L('Loading flood risk…', 'កំពុងផ្ទុក…')} />
        ) : flood.data ? (
          <div className="space-y-2.5 text-[14px]">
            <span
              className="inline-flex rounded-full px-3 py-1 text-[12px] font-bold"
              style={levelStyle(flood.data.riskLevel)}
            >
              {levelText(flood.data.riskLevel)}
            </span>
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-well px-3 py-2">
                <dt className="text-[12px] text-fg2">{t.L('7-day rain', 'ភ្លៀង ៧ ថ្ងៃ')}</dt>
                <dd className="font-semibold tabular-nums">
                  {typeof flood.data.total7DayRainMm === 'number'
                    ? `${t.num(flood.data.total7DayRainMm, 1)} ${t.unit.mm}`
                    : '–'}
                </dd>
              </div>
              <div className="rounded-xl bg-well px-3 py-2">
                <dt className="text-[12px] text-fg2">{t.L('Peak flow', 'លំហូរទឹកខ្ពស់')}</dt>
                <dd className="font-semibold tabular-nums">
                  {typeof flood.data.peak7DayDischargeM3s === 'number'
                    ? `${t.num(flood.data.peak7DayDischargeM3s, 0)} m³/s`
                    : '–'}
                </dd>
              </div>
            </dl>
            <p className="leading-relaxed text-fg2">
              {lang === 'kh' ? flood.data.adviceKh : flood.data.adviceEn}
            </p>
          </div>
        ) : (
          <p className="text-[14px] text-fg2">{t.L('Flood telemetry unavailable.', 'គ្មានទិន្នន័យទឹកជំនន់។')}</p>
        )}
      </SolidCard>

      {/* Health: the same province reading as on the Home page, so both pages always show the same numbers. */}
      <SolidCard title={t.L('Health, UV & air guide', 'សុខភាព កាំរស្មី UV និងខ្យល់')} note={t.L('Province data, DataEF', 'ទិន្នន័យខេត្ត DataEF')}>
        {reading ? (
          <div className="space-y-2.5 text-[14px]">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone={heat.tone}>{t.L('Heat', 'កម្ដៅ')}: {t.pick(heat.label)}</Pill>
              <Pill tone={uv.tone}>UV: {uv.tone === 'none' ? '' : `${t.num(Math.round(reading.uv!))} · `}{t.pick(uv.label)}{uvFrom && ` (${t.digits(uvFrom)})`}</Pill>
              <Pill tone="none">PM2.5: {reading.pm25 === null ? t.L('Missing', 'គ្មានទិន្នន័យ') : `${t.num(reading.pm25, 1)} µg/m³`}</Pill>
            </div>
            <ul className="space-y-1 text-[13.5px] leading-relaxed text-fg2">
              {heat.tip && <li>• {t.pick(heat.tip)}</li>}
              {uv.tip && <li>• {t.pick(uv.tip)}</li>}
              {heat.tone === 'green' && uv.tone === 'green' && !uv.tip && <li>• {t.L('Nothing special for heat or sun right now.', 'ឥឡូវនេះ គ្មានអ្វីពិសេសអំពីកម្ដៅ ឬពន្លឺថ្ងៃទេ។')}</li>}
              {reading.pm25 !== null && <li>• {t.L('PM2.5 is the latest value. A health level needs the average of 24 hours, so none is given.', 'PM2.5 គឺជាតម្លៃចុងក្រោយ។ កម្រិតសុខភាពត្រូវការមធ្យម ២៤ ម៉ោង ដូច្នេះមិនមានការចាត់ថ្នាក់ទេ។')}</li>}
            </ul>
            {now !== null && <p className="text-[13px] text-fg2">{t.L('One value for the whole province', 'តម្លៃមួយសម្រាប់ខេត្តទាំងមូល')} · {ageText(reading.updated, now, t)}</p>}
          </div>
        ) : readingsLoading ? (
          <LoadingLines lines={2} height={36} label={t.L('Loading health guide…', 'កំពុងផ្ទុក…')} />
        ) : (
          <p className="text-[14px] text-fg2">{t.L('Health guide unavailable.', 'គ្មានទិន្នន័យសុខភាព។')}</p>
        )}
      </SolidCard>

      {/* Marine & Fishing Safety */}
      <SolidCard
        title={t.L('Marine & fishing safety', 'សុវត្ថិភាពសមុទ្រ និងនេសាទ')}
        note={t.L('Coastal waves', 'រលកសមុទ្រ')}
      >
        {marine.loading ? (
          <LoadingLines lines={2} height={36} label={t.L('Loading marine safety…', 'កំពុងផ្ទុក…')} />
        ) : marine.data ? (
          <div className="space-y-2.5 text-[14px]">
            <span
              className="inline-flex rounded-full px-3 py-1 text-[12px] font-bold"
              style={levelStyle(marine.data.safetyStatus)}
            >
              {levelText(marine.data.safetyStatus)}
            </span>
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-well px-3 py-2">
                <dt className="text-[12px] text-fg2">{t.L('Current wave', 'រលកបច្ចុប្បន្ន')}</dt>
                <dd className="font-semibold tabular-nums">
                  {typeof marine.data.currentWaveHeightM === 'number'
                    ? `${t.num(marine.data.currentWaveHeightM, 2)} m`
                    : '–'}
                </dd>
              </div>
              <div className="rounded-xl bg-well px-3 py-2">
                <dt className="text-[12px] text-fg2">{t.L('24h max wave', 'រលកខ្ពស់ ២៤ម៉')}</dt>
                <dd className="font-semibold tabular-nums">
                  {typeof marine.data.maxWaveHeight24hM === 'number'
                    ? `${t.num(marine.data.maxWaveHeight24hM, 2)} m`
                    : '–'}
                </dd>
              </div>
            </dl>
            <p className="leading-relaxed text-fg2">
              {lang === 'kh' ? marine.data.adviceKh : marine.data.adviceEn}
            </p>
          </div>
        ) : (
          <p className="text-[14px] text-fg2">
            {t.L(
              'Marine wave monitoring applies to coastal provinces (Kampot, Kep, Koh Kong, Preah Sihanouk).',
              'ការតាមដានរលកសមុទ្រអនុវត្តសម្រាប់ខេត្តជាប់ឆ្នេរ (កំពត កែប កោះកុង ព្រះសីហនុ)។',
            )}
          </p>
        )}
      </SolidCard>
    </div>
  );
}
