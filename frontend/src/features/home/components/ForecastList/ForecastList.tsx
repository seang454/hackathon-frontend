'use client';
import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { dayCondition, isCompleteDay } from '@/lib/domain/condition';
import { ALERT_TITLE, forecastAlerts, levelOf } from '@/lib/domain/rules';
import { LevelLabel } from '@/components/ui/LevelLabel';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { IconChevron } from '@/components/ui/Icons';
import type { ForecastDay } from '@/types/api';
import type { WeatherState } from '@/providers/WeatherProvider';
import { SolidCard, LoadingLines, MissingNote } from '@/components/ui/SolidCard';

/** Three days. Icon, temperature and warning level are always visible; tapping opens the rest in place. */
export function ForecastList({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { days, drill, forecastLoading, forecast } = home;
  return (
    <SolidCard title={t.L('Next 3 days', '៣ ថ្ងៃខាងមុខ')} note={drill ? t.L('Drill numbers', 'លេខសមយុទ្ធ') : t.L('Model forecast', 'ការព្យាករណ៍តាមម៉ូដែល')}>
      {days?.length ? (
        <ul className="-mb-1.5 divide-y divide-hair">
          {[0, 1, 2].map((i) => <Day key={i} day={days[i]} index={i} />)}
        </ul>
      ) : forecastLoading ? (
        <LoadingLines height={77} label={t.L('Loading the forecast…', 'កំពុងបើកការព្យាករណ៍…')} />
      ) : (
        <MissingNote text={t.L('The forecast is missing. The data service did not answer.', 'គ្មានទិន្នន័យព្យាករណ៍ទេ។ សេវាទិន្នន័យមិនឆ្លើយតប។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={forecast.retry} />
      )}
    </SolidCard>
  );
}

function Day({ day, index }: { day: ForecastDay | undefined; index: number }) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const id = useId();
  const heading = day?.date ? t.dayHeading(index, day.date) : t.L(`Day ${index + 1}`, `ថ្ងៃទី ${t.digits(index + 1)}`);

  if (!isCompleteDay(day)) {
    return (
      <li className="flex min-h-[76px] items-center justify-between gap-3 py-2">
        <span className="text-[16px] font-semibold">{heading}</span>
        <span className="text-[15px] text-fg2">{t.L('Forecast missing', 'គ្មានទិន្នន័យព្យាករណ៍')}</span>
      </li>
    );
  }

  const condition = dayCondition(day);
  const alerts = forecastAlerts([day]);
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className="grid min-h-[80px] w-full grid-cols-[38px_minmax(0,1fr)_auto_18px] items-center gap-x-3 rounded-xl py-2 text-left text-fg lg:grid-cols-[42px_minmax(0,1fr)_150px_56px_18px]">
        <WeatherIcon icon={condition.icon} size={38} />
        <span className="min-w-0">
          <span className="block text-[16px] font-semibold leading-[1.6]">
            {heading} <span className="whitespace-nowrap text-[14px] font-normal text-fg2">{t.dayMonth(day.date)}</span>
          </span>
          <span className="block text-[14px] leading-[1.6]">{t.pick(condition.label)}</span>
          <span className="block leading-[1.6] lg:hidden"><LevelLabel level={levelOf(alerts)} /></span>
        </span>
        <span className="hidden lg:block"><LevelLabel level={levelOf(alerts)} /></span>
        <span className="text-right text-[26px] font-medium leading-none tabular-nums">{t.num(day.maxTempC)}°</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.35 }} className="text-fg2">
          <IconChevron size={18} />
        </motion.span>
      </button>
      <motion.div
        id={id}
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={reduce ? { duration: 0.15 } : { type: 'spring', bounce: 0, duration: 0.4 }}
        className="overflow-hidden"
        inert={!open}
      >
        <dl className="mb-3 grid grid-cols-3 gap-2 rounded-2xl bg-well p-3.5">
          <Detail label={t.L('Rain', 'ភ្លៀង')} value={`${t.num(day.rainMm, 1)} ${t.unit.mm}`} />
          <Detail label={t.L('Rain chance', 'ឱកាសភ្លៀង')} value={`${t.num(day.rainChance)}%`} />
          <Detail label={t.L('Gusts', 'ខ្យល់កន្ត្រាក់')} value={`${t.num(day.maxGustKmh)} ${t.unit.kmh}`} />
          <div className="col-span-3 border-t border-hair pt-2 text-[14px] leading-relaxed">
            {alerts.length
              ? `${t.L('Why this level: ', 'មូលហេតុ៖ ')}${alerts.map((a) => t.pick(ALERT_TITLE[a.type])).join(t.L(', ', ' '))}`
              : t.L('No number passes a warning limit.', 'គ្មានលេខណាលើសកម្រិតព្រមានទេ។')}
          </div>
        </dl>
      </motion.div>
    </li>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] leading-relaxed text-fg2">{label}</dt>
      <dd className="text-[15px] font-semibold leading-relaxed">{value}</dd>
    </div>
  );
}
