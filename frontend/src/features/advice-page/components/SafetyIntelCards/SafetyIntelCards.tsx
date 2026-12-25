'use client';
import { SolidCard, LoadingLines } from '@/components/ui/SolidCard';
import { useResource } from '@/hooks/useResource';
import { getJson } from '@/lib/api/client';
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

interface HealthGuide {
  locationCode: string;
  feelslikeC: number | null;
  uv: number | null;
  pm25: number | null;
  heatLevel: string;
  uvLevel: string;
  aqiLevel: string;
  adviceEn: string[];
  adviceKh: string[];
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

/** Live Flood Risk (GloFAS), Health/UV/PM2.5 Guide, and Coastal Marine Safety cards. */
export function SafetyIntelCards() {
  const { t, lang } = useLanguage();
  const { communeCode } = useWeather();
  const code = communeCode || '12';
  const levelText = (level: string) => (LEVEL_TEXT[level] ? t.L(...LEVEL_TEXT[level]) : level);

  const flood = useResource(`intel:flood:${code}`, () =>
    getJson<FloodRisk>(`/alerts/flood-risk?code=${encodeURIComponent(code)}`),
  );
  const health = useResource(`intel:health:${code}`, () =>
    getJson<HealthGuide>(`/weather/health-guide?code=${encodeURIComponent(code)}`),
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

      {/* Health / Heat / UV / PM2.5 Guide */}
      <SolidCard
        title={t.L('Health, UV & air guide', 'សុខភាព កាំរស្មី UV និងខ្យល់')}
        note={t.L('Province data, DataEF', 'ទិន្នន័យខេត្ត DataEF')}
      >
        {health.loading ? (
          <LoadingLines lines={2} height={36} label={t.L('Loading health guide…', 'កំពុងផ្ទុក…')} />
        ) : health.data ? (
          <div className="space-y-2.5 text-[14px]">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-bold" style={levelStyle(health.data.heatLevel)}>
                {t.L('Heat', 'កម្ដៅ')}: {levelText(health.data.heatLevel)}
              </span>
              <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-bold" style={levelStyle(health.data.uvLevel)}>
                UV: {levelText(health.data.uvLevel)}
              </span>
              <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-bold" style={levelStyle('UNKNOWN')}>
                PM2.5: {typeof health.data.pm25 === 'number' ? `${t.num(health.data.pm25, 1)} µg/m³` : levelText('UNKNOWN')}
              </span>
            </div>
            <ul className="space-y-1 text-[13.5px] leading-relaxed text-fg2">
              {(lang === 'kh' ? health.data.adviceKh : health.data.adviceEn).slice(0, 3).map((tip) => (
                <li key={tip}>• {tip}</li>
              ))}
            </ul>
          </div>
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
