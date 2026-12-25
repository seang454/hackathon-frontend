'use client';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '@/components/layout/PageHeader';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { Segmented } from '@/components/ui/Segmented';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';
import { useResource } from '@/hooks/useResource';
import { useProvinces } from '@/hooks/useWeatherData';
import { getJson } from '@/lib/api/client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';

interface HistoryPoint {
  fetchedAt: string;
  tempC: number | null;
  feelslikeC: number | null;
  humidity: number | null;
  precipMm: number | null;
  windKph: number | null;
  uv: number | null;
  conditionText: string | null;
}

interface RankingRow {
  rank: number;
  provinceCode: string;
  provinceNameEn: string;
  provinceNameKh: string;
  metric: string;
  value: number | null;
  unit: string;
}

interface ClimateSummary {
  locationCode: string;
  locationNameEn: string;
  locationNameKh: string;
  startDate: string;
  endDate: string;
  /** Null when the archive has no complete year. */
  avgMaxTempC: number | null;
  avgMinTempC: number | null;
  totalRainfallMm: number | null;
  rainyDaysCount: number | null;
}

interface CompareRow {
  locationCode: string;
  locationNameEn: string;
  locationNameKh: string;
  tempC?: number | null;
  humidity?: number | null;
  windKph?: number | null;
  pm25?: number | null;
  uv?: number | null;
  conditionText?: string | null;
}

type MetricKey = 'temp' | 'rain' | 'aqi' | 'uv';

export function AnalyticsPage() {
  const { t, lang } = useLanguage();
  const { communeCode } = useWeather();
  const provinces = useProvinces();

  const [provinceCode, setProvinceCode] = useState(() => communeCode.slice(0, 2) || '12');
  const [days, setDays] = useState<'3' | '7' | '14'>('7');
  const [metric, setMetric] = useState<MetricKey>('temp');
  const [year, setYear] = useState<'2024' | '2025'>('2025');
  const [compareCodes, setCompareCodes] = useState<string[]>(['12', '17', '02', '07']);

  const history = useResource(`analytics:history:${provinceCode}:${days}`, () =>
    getJson<HistoryPoint[]>(`/weather/history?provinceCode=${encodeURIComponent(provinceCode)}&days=${days}`),
  );
  const leaderboard = useResource(`analytics:rank:${metric}`, () =>
    getJson<RankingRow[]>(`/analytics/comparison?metric=${metric}`),
  );
  const climate = useResource(`analytics:climate:${provinceCode}:${year}`, () =>
    getJson<ClimateSummary>(`/analytics/climate-comparison?code=${encodeURIComponent(provinceCode)}&year=${year}`),
  );
  const compareKey = compareCodes.join(',');
  const compared = useResource(compareKey ? `analytics:compare:${compareKey}` : null, () =>
    getJson<CompareRow[]>(`/analytics/compare?codes=${encodeURIComponent(compareKey)}`),
  );

  const areaData = useMemo(() => {
    const rows = history.data ?? [];
    // A missing value stays missing, so the line has a gap there.
    const value = (n: number | null | undefined) => (typeof n === 'number' ? Number(n.toFixed(1)) : null);
    const points = rows.map((r) => ({
      time: r.fetchedAt.slice(5, 16).replace('T', ' '),
      temp: value(r.tempC),
      feelsLike: value(r.feelslikeC),
    }));
    return points.some((p) => p.temp !== null) ? points : [];
  }, [history.data]);

  const barData = useMemo(() => {
    return (leaderboard.data ?? [])
      .filter((r) => typeof r.value === 'number' && Number.isFinite(r.value))
      .slice(0, 10)
      .map((r) => ({
        name: lang === 'kh' ? r.provinceNameKh : r.provinceNameEn,
        value: Number((r.value ?? 0).toFixed(1)),
        unit: r.unit,
      }));
  }, [leaderboard.data, lang]);

  const provinceList = provinces.data?.data ?? [];
  const noData = t.L('No data', 'គ្មានទិន្នន័យ');

  function toggleCompare(code: string) {
    setCompareCodes((prev) => {
      if (prev.includes(code)) return prev.length > 1 ? prev.filter((c) => c !== code) : prev;
      return prev.length >= 5 ? [...prev.slice(1), code] : [...prev, code];
    });
  }

  return (
    <>
      <PageHeader title={t.L('Weather Analytics', 'វិភាគទិន្នន័យអាកាសធាតុ')}>
        {t.L(
          'Interactive temperature trends, 25-province rankings, and historical climate comparison.',
          'ក្រាហ្វនិន្នាការសីតុណ្ហភាព ចំណាត់ថ្នាក់ខេត្តទាំង ២៥ និងការប្រៀបធៀបអាកាសធាតុប្រវត្តិសាស្ត្រ។',
        )}
      </PageHeader>

      <div className="space-y-5">
        {/* Controls Bar */}
        <section className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-[24px] p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-fg">
              <span>{t.L('Province', 'ខេត្ត')}:</span>
              <GlassSelect
                compact
                ariaLabel={t.L('Province', 'ខេត្ត')}
                value={provinceCode}
                onChange={setProvinceCode}
                className="min-w-[200px]"
                options={provinceList.map((p) => ({ value: p.code, label: t.pick(p) }))}
              />
            </div>
          </div>
          <Segmented
            label={t.L('History range', 'រយៈពេល')}
            value={days}
            onChange={setDays}
            options={[
              { value: '3', label: t.L('3 days', '៣ ថ្ងៃ') },
              { value: '7', label: t.L('7 days', '៧ ថ្ងៃ') },
              { value: '14', label: t.L('14\u00a0days', '១៤\u00a0ថ្ងៃ') },
            ]}
          />
        </section>

        {/* shadcn/ui-style Area Chart: Temperature & Feels-Like Trend */}
        <SolidCard
          title={t.L('Temperature & Feels-Like Trend', 'ក្រាហ្វនិន្នាការសីតុណ្ហភាព និងអារម្មណ៍កម្ដៅ')}
          note={t.L('Saved province readings', 'ទិន្នន័យខេត្តដែលបានរក្សាទុក')}
        >
          {history.loading ? (
            <LoadingLines lines={3} height={60} label={t.L('Loading chart…', 'កំពុងផ្ទុកក្រាហ្វ…')} />
          ) : history.error ? (
            <MissingNote
              text={t.L('Could not load weather history.', 'មិនអាចផ្ទុកប្រវត្តិអាកាសធាតុបានទេ។')}
              action={t.L('Try again', 'សាកម្ដងទៀត')}
              onRetry={history.retry}
            />
          ) : areaData.length > 0 ? (
            <div className="h-[310px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillFeelsLike" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="fillTemp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f5f73" stopOpacity={0.55} />
                      <stop offset="95%" stopColor="#0f5f73" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--c-hair)" />
                  <XAxis
                    dataKey="time"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={32}
                    tick={{ fill: 'var(--c-fg2)', fontSize: 12 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--c-fg2)', fontSize: 12 }}
                    unit="°"
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--c-card)',
                      borderColor: 'var(--c-hair)',
                      borderRadius: 14,
                      boxShadow: 'var(--c-shadow)',
                      color: 'var(--c-fg)',
                      fontSize: 13,
                    }}
                  />
                  <Area
                    type="natural"
                    dataKey="feelsLike"
                    name={t.L('Feels like (°C)', 'អារម្មណ៍កម្ដៅ (°C)')}
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fill="url(#fillFeelsLike)"
                  />
                  <Area
                    type="natural"
                    dataKey="temp"
                    name={t.L('Temperature (°C)', 'សីតុណ្ហភាព (°C)')}
                    stroke="#0f5f73"
                    strokeWidth={2.2}
                    fill="url(#fillTemp)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="rounded-xl bg-well p-4 text-[14px] text-fg2">
              {t.L('Not enough historical snapshots recorded yet for this province.', 'មិនទាន់មានទិន្នន័យប្រវត្តិគ្រប់គ្រាន់សម្រាប់ខេត្តនេះទេ។')}
            </p>
          )}
        </SolidCard>

        {/* Leaderboard Bar Chart + Historical Annual Climate Summary */}
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <SolidCard
            title={t.L('Top 10 Provinces Leaderboard', 'ចំណាត់ថ្នាក់ខេត្តទាំង ១០')}
            note={
              <div className="flex flex-wrap gap-1">
                {(['temp', 'rain', 'aqi', 'uv'] as MetricKey[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetric(m)}
                    className={`min-h-8 rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                      metric === m ? 'bg-accent text-on-accent' : 'bg-well text-fg2 hover:text-fg'
                    }`}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>
            }
          >
            {leaderboard.loading ? (
              <LoadingLines lines={3} height={54} label={t.L('Loading rankings…', 'កំពុងផ្ទុកចំណាត់ថ្នាក់…')} />
            ) : leaderboard.error ? (
              <MissingNote
                text={t.L('Could not load the ranking.', 'មិនអាចផ្ទុកចំណាត់ថ្នាក់បានទេ។')}
                action={t.L('Try again', 'សាកម្ដងទៀត')}
                onRetry={leaderboard.retry}
              />
            ) : barData.length > 0 ? (
              <>
              <p className="text-[12.5px] text-fg2">
                {t.L(
                  `${leaderboard.data?.length ?? 0} of 25 provinces have recent data. Older readings are left out.`,
                  `មាន ${t.digits(leaderboard.data?.length ?? 0)} ក្នុងចំណោម ២៥ ខេត្តដែលមានទិន្នន័យថ្មី។ ទិន្នន័យចាស់មិនត្រូវបានរាប់បញ្ចូលទេ។`,
                )}
              </p>
              <div className="h-[300px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }}>
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--c-hair)" />
                    <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: 'var(--c-fg2)', fontSize: 12 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--c-fg)', fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--c-card)',
                        borderColor: 'var(--c-hair)',
                        borderRadius: 14,
                        color: 'var(--c-fg)',
                        fontSize: 13,
                      }}
                    />
                    <Bar dataKey="value" fill="#0f5f73" radius={[0, 8, 8, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              </>
            ) : (
              <p className="text-[14px] text-fg2">{t.L('No recent readings to rank.', 'គ្មានទិន្នន័យថ្មីសម្រាប់ចំណាត់ថ្នាក់ទេ។')}</p>
            )}
          </SolidCard>

          <SolidCard
            title={t.L('Annual Climate Summary', 'សង្ខេបអាកាសធាតុប្រចាំឆ្នាំ')}
            note={
              <div className="flex gap-1">
                {(['2024', '2025'] as const).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYear(y)}
                    className={`min-h-8 rounded-full px-3 py-1 text-[12px] font-semibold ${
                      year === y ? 'bg-accent text-on-accent' : 'bg-well text-fg2 hover:text-fg'
                    }`}
                  >
                    {t.digits(y)}
                  </button>
                ))}
              </div>
            }
          >
            {climate.loading ? (
              <LoadingLines lines={3} height={44} label={t.L('Loading archive…', 'កំពុងផ្ទុក…')} />
            ) : climate.data ? (
              <div className="space-y-3">
                <dl className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-well p-3">
                    <dt className="text-[12px] text-fg2">{t.L('Avg Max Temp', 'សីតុណ្ហភាពអតិបរមា')}</dt>
                    <dd className="text-[20px] font-bold tabular-nums">{climate.data.avgMaxTempC === null ? noData : `${t.num(climate.data.avgMaxTempC, 1)}°C`}</dd>
                  </div>
                  <div className="rounded-xl bg-well p-3">
                    <dt className="text-[12px] text-fg2">{t.L('Avg Min Temp', 'សីតុណ្ហភាពអប្បបរមា')}</dt>
                    <dd className="text-[20px] font-bold tabular-nums">{climate.data.avgMinTempC === null ? noData : `${t.num(climate.data.avgMinTempC, 1)}°C`}</dd>
                  </div>
                  <div className="rounded-xl bg-well p-3">
                    <dt className="text-[12px] text-fg2">{t.L('Total Rainfall', 'ទឹកភ្លៀងសរុប')}</dt>
                    <dd className="text-[20px] font-bold tabular-nums">{climate.data.totalRainfallMm === null ? noData : `${t.num(climate.data.totalRainfallMm, 0)} ${t.unit.mm}`}</dd>
                  </div>
                  <div className="rounded-xl bg-well p-3">
                    <dt className="text-[12px] text-fg2">{t.L('Rainy Days', 'ចំនួនថ្ងៃភ្លៀង')}</dt>
                    <dd className="text-[20px] font-bold tabular-nums">{climate.data.rainyDaysCount === null ? noData : t.digits(climate.data.rainyDaysCount)}</dd>
                  </div>
                </dl>
                <p className="rounded-xl bg-well p-3.5 text-[13.5px] leading-relaxed text-fg2">
                  {[climate.data.avgMaxTempC, climate.data.avgMinTempC, climate.data.totalRainfallMm].includes(null)
                    ? t.L('The archive has no complete year for some values, so we do not show them.', 'ទិន្នន័យប្រវត្តិមិនគ្រប់មួយឆ្នាំសម្រាប់តម្លៃខ្លះទេ ដូច្នេះយើងមិនបង្ហាញវាទេ។')
                    : t.L('Calculated from every day of the year. A rainy day has at least 1 mm of rain.', 'គណនាពីគ្រប់ថ្ងៃក្នុងឆ្នាំ។ ថ្ងៃភ្លៀងមានទឹកភ្លៀងយ៉ាងតិច ១ ម.ម។')}
                </p>
              </div>
            ) : (
              <p className="text-[14px] text-fg2">{t.L('Historical archive unavailable.', 'គ្មានទិន្នន័យប្រវត្តិសាស្ត្រ។')}</p>
            )}
          </SolidCard>
        </div>

        {/* Side-by-side Province Comparison */}
        <SolidCard
          title={t.L('Side-by-Side Province Comparison', 'ប្រៀបធៀបខេត្តទល់មុខគ្នា')}
          note={t.L('Select up to 5 provinces', 'ជ្រើសបានរហូតដល់ ៥ ខេត្ត')}
        >
          <div className="mb-4 flex flex-wrap gap-1.5">
            {provinceList.slice(0, 12).map((p) => {
              const on = compareCodes.includes(p.code);
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => toggleCompare(p.code)}
                  className={`v2-press rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                    on ? 'bg-accent text-on-accent' : 'bg-well text-fg hover:bg-fg/10'
                  }`}
                >
                  {t.pick(p)}
                </button>
              );
            })}
          </div>
          {compared.data?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {compared.data.map((item) => (
                <div key={item.locationCode} className="rounded-2xl border border-hair bg-well p-4">
                  <p className="font-semibold text-fg">
                    {lang === 'kh' ? item.locationNameKh : item.locationNameEn}
                  </p>
                  <p className="mt-1 text-[28px] font-light tabular-nums text-fg">
                    {typeof item.tempC === 'number' ? `${t.num(item.tempC, 1)}°` : '–'}
                  </p>
                  <p className="text-[12.5px] text-fg2">{item.conditionText ?? ''}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-1.5 border-t border-hair pt-2.5 text-[12px]">
                    <div>
                      <dt className="text-fg2">{t.L('Humidity', 'សំណើម')}</dt>
                      <dd className="font-semibold">{typeof item.humidity === 'number' ? `${t.num(item.humidity)}%` : '–'}</dd>
                    </div>
                    <div>
                      <dt className="text-fg2">{t.L('Wind', 'ខ្យល់')}</dt>
                      <dd className="font-semibold">{typeof item.windKph === 'number' ? `${t.num(item.windKph, 0)} ${t.unit.kmh}` : '–'}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          ) : null}
        </SolidCard>
      </div>
    </>
  );
}
