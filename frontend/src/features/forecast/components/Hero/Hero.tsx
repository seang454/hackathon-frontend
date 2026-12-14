'use client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { LEVELS } from '@/lib/domain/levels';
import { ALERT_TITLE } from '@/lib/domain/rules';
import { WarningBadge } from '@/components/ui/WarningBadge';
import { ErrorState, Skeleton, SourceTag } from '@/components/ui/States';
import { IconPin } from '@/components/ui/Icons';
import type { CommuneDetail, ForecastDay, Reading } from '@/types/api';
import type { Alert, Level } from '@/types/domain';
import type { Resource } from '@/hooks/useResource';
import { forecastAlerts, levelOf } from '@/lib/domain/rules';

interface Props {
  commune: CommuneDetail | undefined;
  reading: Reading | undefined;
  readingsAsOf: string | undefined;
  forecast: Resource<{ data: ForecastDay[] }>;
  top: Alert | undefined;
  level: Level;
  drill: boolean;
}

/** Navy hero: place, current temperature (snapshot), top warning and the 3-day sample forecast. */
export function Hero({ commune, reading, readingsAsOf, forecast, top, level, drill }: Props) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const days = forecast.data?.data ?? [];

  return (
    <section id="overview" aria-label={t.L('Overview', 'ទិដ្ឋភាពទូទៅ')} className="relative overflow-hidden rounded-[var(--radius-card)] bg-gradient-to-br from-navy-900 via-navy-700 to-blue-600 p-6 text-white shadow-[var(--shadow-card)] sm:p-8">
      <Sky />
      <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm text-sky-200">
            <IconPin size={16} />
            {commune ? `${t.pick(commune.district)} · ${t.pick(commune.province)}` : <Skeleton className="h-4 w-40 bg-white/20" />}
          </p>
          <AnimatePresence mode="wait">
            <motion.h1
              key={commune?.code ?? 'loading'}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="mt-1 text-4xl font-bold leading-tight sm:text-5xl lg:text-[56px]"
            >
              {commune ? t.pick(commune) : '…'}
            </motion.h1>
          </AnimatePresence>
          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
            <div className="flex items-start">
              <motion.span key={reading?.tempC} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="text-7xl font-light leading-none sm:text-8xl">
                {reading ? t.num(reading.tempC) : '–'}
              </motion.span>
              <span className="mt-2 text-2xl font-light">°C</span>
            </div>
            <div className="pb-2 text-sm">
              <p className="text-lg font-medium">{reading ? t.condition(reading.condition) : ''}</p>
              <p className="text-sky-200">
                {reading && t.L(`Feels like ${t.num(reading.heatIndexC)}°`, `មានអារម្មណ៍ដូច ${t.num(reading.heatIndexC)}°`)}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-sky-200">
                <SourceTag kind="snapshot" onDark />
                {readingsAsOf ? t.L(`DataEF · ${t.dateTime(readingsAsOf)}`, `DataEF · ${t.dateTime(readingsAsOf)}`) : ''}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {forecast.data && reading ? (
              <WarningBadge level={level} onDark />
            ) : (
              <span className="text-sm font-semibold">{t.L('Warnings not checked: data missing', 'មិនទាន់ពិនិត្យការព្រមាន៖ គ្មានទិន្នន័យ')}</span>
            )}
            {top && (
              <span className="text-sm text-white/90">
                {t.pick(ALERT_TITLE[top.type])} · {top.day < 0 ? t.L('now', 'ពេលនេះ') : t.dayWord(top.day)}
              </span>
            )}
            {drill && <SourceTag kind="drill" />}
          </div>
        </div>

        <div id="forecast" className="w-full lg:w-[460px]">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-sky-200">{t.L('Next 3 days', '៣ ថ្ងៃខាងមុខ')}</h2>
            <SourceTag kind={drill ? 'drill' : 'sample'} onDark />
          </div>
          {forecast.error && !forecast.data ? (
            <ErrorState error={forecast.error} onRetry={forecast.retry} compact />
          ) : (
            <ul className="grid grid-cols-3 gap-2.5">
              {(days.length ? days : [null, null, null]).map((d, i) => (
                <ForecastCard key={d?.date ?? i} day={d} index={i} loading={forecast.loading} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function ForecastCard({ day, index, loading }: { day: ForecastDay | null; index: number; loading: boolean }) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  if (!day) {
    return (
      <li className="rounded-2xl border border-white/15 bg-white/10 p-3">
        <Skeleton className="mb-2 h-4 w-16 bg-white/20" />
        <Skeleton className="mb-2 h-8 w-12 bg-white/20" />
        <Skeleton className="h-3 w-full bg-white/20" />
      </li>
    );
  }
  const lvl = levelOf(forecastAlerts([day]));
  const info = LEVELS[lvl];
  return (
    <motion.li
      layout
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: loading ? 0.6 : 1, y: 0 }}
      transition={{ delay: reduce ? 0 : index * 0.06, duration: 0.3 }}
      className="rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md"
    >
      <p className="text-sm font-semibold">{t.dayHeading(index, day.date)}</p>
      <p className="text-xs text-sky-200">{t.date(day.date)}</p>
      <p className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-semibold">{t.num(day.maxTempC)}°</span>
      </p>
      <dl className="mt-1 space-y-0.5 text-xs text-white/85">
        <div className="flex justify-between gap-1"><dt>{t.L('Rain', 'ភ្លៀង')}</dt><dd>{t.num(day.rainMm, day.rainMm < 10 ? 1 : 0)} {t.unit.mm}</dd></div>
        <div className="flex justify-between gap-1"><dt>{t.L('Chance', 'ឱកាស')}</dt><dd>{t.num(day.rainChance)}%</dd></div>
        <div className="flex justify-between gap-1"><dt>{t.L('Gust', 'ខ្យល់')}</dt><dd>{t.num(day.maxGustKmh)}</dd></div>
      </dl>
      <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold">
        <span className="size-2 rounded-full" style={{ background: info.color }} aria-hidden="true" />
        {t.pick(info)}
      </p>
    </motion.li>
  );
}

/** Quiet decorative cloud and rain. Paused under reduced motion (see globals.css). */
function Sky() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute -right-6 -top-4 h-56 w-80 opacity-35 sm:opacity-50" viewBox="0 0 320 220">
      <g className="wfc-cloud">
        <ellipse cx="170" cy="70" rx="70" ry="44" fill="#fff" opacity="0.9" />
        <ellipse cx="115" cy="88" rx="50" ry="34" fill="#fff" opacity="0.85" />
        <ellipse cx="225" cy="92" rx="48" ry="30" fill="#fff" opacity="0.85" />
        <rect x="80" y="88" width="190" height="34" rx="17" fill="#fff" opacity="0.85" />
      </g>
      {[100, 135, 170, 205, 240].map((x, i) => (
        <line key={x} x1={x} y1="135" x2={x - 6} y2="152" stroke="#a9cff2" strokeWidth="3" strokeLinecap="round" className="wfc-drop" style={{ animationDelay: `${i * 0.45}s` }} />
      ))}
    </svg>
  );
}
