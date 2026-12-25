'use client';
import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { dayCondition, isCompleteDay } from '@/lib/domain/condition';
import { LEVELS } from '@/lib/domain/levels';
import { ALERT_TITLE, forecastAlerts, levelOf } from '@/lib/domain/rules';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { IconChevron } from '@/components/ui/Icons';
import { LoadingLines, MissingNote } from '@/components/ui/SolidCard';
import type { ForecastDay } from '@/types/api';
import type { Level } from '@/types/domain';
import type { WeatherState } from '@/providers/WeatherProvider';
import { observedToIcon, translateLiveCondition } from './V3TodayCard';

/** V3 Next 7 days (1-week) card: pill warning chips and an active accent-highlighted row when expanded. */
export function V3ForecastCard({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { days, drill, forecastLoading, forecast, reading } = home;
  const [selected, setSelected] = useState<number | null>(null);
  const visibleDays = days?.slice(0, 7) ?? [];
  const liveTodayCondition = !drill ? reading?.condition?.trim() : undefined;

  return (
    <section
      aria-label={t.L('Daily forecast', 'ការព្យាករណ៍ប្រចាំថ្ងៃ')}
      className="glass-card rounded-3xl p-5 text-fg"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-medium leading-snug">{t.L('Daily forecast', 'ការព្យាករណ៍ប្រចាំថ្ងៃ')}</h2>
        <p className="text-[13px] text-fg2">
          {drill ? t.L('Drill numbers', 'លេខសមយុទ្ធ') : t.L('High / low', 'ខ្ពស់ / ទាប')}
        </p>
      </div>

      {visibleDays.length ? (
        <ul className="flex flex-col gap-2">
          {visibleDays.map((day, i) => (
            <DayRow
              key={day.date || i}
              day={day}
              index={i}
              liveCondition={i === 0 ? liveTodayCondition : undefined}
              open={selected === i}
              onToggle={() => setSelected((prev) => (prev === i ? null : i))}
            />
          ))}
        </ul>
      ) : forecastLoading ? (
        <LoadingLines height={78} label={t.L('Loading the forecast…', 'កំពុងបើកការព្យាករណ៍…')} />
      ) : (
        <MissingNote
          text={t.L("Couldn't load the forecast — try again", 'មិនអាចទាញការព្យាករណ៍បានទេ — សូមសាកម្ដងទៀត')}
          action={t.L('Try again', 'សាកម្ដងទៀត')}
          onRetry={forecast.retry}
        />
      )}
    </section>
  );
}

function DayRow({
  day,
  index,
  liveCondition,
  open,
  onToggle,
}: {
  day: ForecastDay | undefined;
  index: number;
  liveCondition?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const id = useId();
  const heading = day?.date ? t.dayHeading(index, day.date) : t.L(`Day ${index + 1}`, `ថ្ងៃទី ${t.digits(index + 1)}`);

  if (!isCompleteDay(day)) {
    return (
      <li className="flex min-h-[76px] items-center justify-between gap-3 rounded-2xl bg-well/60 px-3.5 py-2.5">
        <span className="text-[15px] font-semibold">{heading}</span>
        <span className="text-[14px] text-fg2">{t.L('Forecast missing', 'គ្មានទិន្នន័យព្យាករណ៍')}</span>
      </li>
    );
  }

  const condition = dayCondition(day);
  const displayIcon = (liveCondition && observedToIcon(liveCondition)) || condition.icon;
  const displayConditionLabel = liveCondition
    ? translateLiveCondition(liveCondition, t.L)
    : t.pick(condition.label);
  const alerts = forecastAlerts([day]);
  const level: Level = levelOf(alerts);

  return (
    <li className="overflow-hidden rounded-2xl">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={`v2-press flex w-full items-center gap-2 rounded-2xl px-2 py-3 sm:gap-3 sm:px-3 text-left transition-colors ${
          open ? 'bg-accent text-on-accent' : 'hover:bg-well/70'
        }`}
      >
        <span
          className={`grid size-9 sm:size-11 shrink-0 place-items-center rounded-full ${
            open ? 'bg-surface text-accent' : 'bg-well text-fg'
          }`}
        >
          <WeatherIcon icon={displayIcon} size={24} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-1.5 leading-snug">
            <span className="text-[15px] font-semibold">{heading}</span>
            <span className={`text-[13px] ${open ? 'opacity-85' : 'text-fg2'}`}>{t.dayMonth(day.date)}</span>
          </span>
          <span className="block text-[14px] leading-snug">{displayConditionLabel}</span>
          <span
            className="mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
            style={{ background: `var(--lvb-${level})`, color: `var(--lvc-${level})` }}
          >
            <LevelIcon level={level} size={14} className="shrink-0" />
            {t.pick(LEVELS[level])}
            {/* A sunny day can still be a warning, for example because of strong wind. */}
            {alerts.length > 0 && `${t.L(': ', '៖ ')}${alerts.map((a) => t.pick(ALERT_TITLE[a.type])).join(t.L(', ', ' '))}`}
          </span>
        </span>

        <span className="shrink-0 text-right tabular-nums">
          <span className="text-[22px] font-light leading-none">{t.num(day.maxTempC)}°</span>
          {day.minTempC !== undefined && (
            <span className={`mt-1 block text-[13px] font-medium ${open ? 'opacity-80' : 'text-fg2'}`}>
              {t.num(day.minTempC)}°
            </span>
          )}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.35 }}
          className={open ? 'opacity-90' : 'text-fg2'}
        >
          <IconChevron size={18} />
        </motion.span>
      </button>

      <motion.div
        id={id}
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={reduce ? { duration: 0.15 } : { type: 'spring', bounce: 0, duration: 0.35 }}
        className="overflow-hidden"
        inert={!open}
      >
        <dl className="mt-2 grid grid-cols-3 gap-2 rounded-2xl bg-well p-3.5 text-fg">
          <div>
            <dt className="text-[13px] text-fg2">{t.L('Rain', 'ភ្លៀង')}</dt>
            <dd className="text-[15px] font-semibold tabular-nums">{`${t.num(day.rainMm, 1)} ${t.unit.mm}`}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-fg2">{t.L('Rain chance', 'ឱកាសភ្លៀង')}</dt>
            <dd className="text-[15px] font-semibold tabular-nums">{`${t.num(day.rainChance)}%`}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-fg2">{t.L('Gusts', 'ខ្យល់កន្ត្រាក់')}</dt>
            <dd className="text-[15px] font-semibold tabular-nums">{`${t.num(day.maxGustKmh)} ${t.unit.kmh}`}</dd>
          </div>
          <div className="col-span-3 border-t border-hair pt-2 text-[13px] leading-relaxed text-fg2">
            {alerts.length
              ? `${t.L('Why this level: ', 'មូលហេតុ៖ ')}${alerts.map((a) => t.pick(ALERT_TITLE[a.type])).join(t.L(', ', ' '))}`
              : t.L('No number passes a warning limit.', 'គ្មានលេខណាលើសកម្រិតព្រមានទេ។')}
          </div>
        </dl>
      </motion.div>
    </li>
  );
}
