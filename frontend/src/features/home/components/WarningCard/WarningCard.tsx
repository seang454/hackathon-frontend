'use client';
import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { LEVELS } from '@/lib/domain/levels';
import { ALERT_TITLE } from '@/lib/domain/rules';
import { alertText, alertWhen } from '@/lib/domain/warningStatus';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { IconAlert, IconChevronRight } from '@/components/ui/Icons';
import type { Level } from '@/types/domain';
import type { WeatherState } from '@/providers/WeatherProvider';
import { WarningsSheet } from '../WarningsSheet';

/** Warnings already shown in this visit. Each one arrives with movement once, then simply stays. */
const arrived = new Set<string>();

/** The most serious warning, on a solid surface. Missing data is its own state, never "No warning". */
export function WarningCard({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const { status, days = [], reading, drill } = home;
  const note = drill ? t.L('Drill, not a real warning', 'សមយុទ្ធ មិនមែនការព្រមានពិត') : t.L('Experimental advisory, not an official warning', 'ការណែនាំសាកល្បង មិនមែនការព្រមានផ្លូវការ');

  if (status.kind === 'loading') {
    return (
      <Shell id="loading" level={null} icon={<span className="size-9 rounded-full border-[3px] border-hair border-t-fg2 motion-safe:animate-spin" />} title={t.L('Checking for warnings…', 'កំពុងពិនិត្យការព្រមាន…')}>
        <span aria-hidden="true" className="block h-[196px] sm:h-[144px]" />
      </Shell>
    );
  }

  if (status.kind === 'missing') {
    const what = status.forecast && status.readings
      ? t.L('The forecast and the last readings are missing.', 'គ្មានទិន្នន័យព្យាករណ៍ និងលេខវាស់ចុងក្រោយ។')
      : status.forecast
        ? t.L('The forecast is missing.', 'គ្មានទិន្នន័យព្យាករណ៍។')
        : t.L('The last readings for this province are missing.', 'គ្មានលេខវាស់ចុងក្រោយសម្រាប់ខេត្តនេះ។');
    return (
      <Shell id={`missing-${home.communeCode}`} level={null} icon={<IconAlert size={36} />} title={t.L('We can’t check for warnings', 'មិនអាចពិនិត្យការព្រមានបានទេ')}>
        <p className="text-[16px] leading-relaxed">{what} {t.L('This does not mean the weather is safe.', 'នេះមិនមានន័យថាអាកាសធាតុមានសុវត្ថិភាពទេ។')}</p>
        <button
          type="button"
          onClick={() => {
            if (status.forecast) home.forecast.retry();
            if (status.readings) home.readings.retry();
          }}
          className="v2-press mt-3 min-h-11 rounded-xl bg-accent px-5 text-[15px] font-semibold text-on-accent"
        >
          {t.L('Try again', 'សាកម្ដងទៀត')}
        </button>
      </Shell>
    );
  }

  if (status.kind === 'clear') {
    return (
      <Shell id={`clear-${home.communeCode}`} level="green" icon={<LevelIcon level="green" size={38} />} title={t.pick(LEVELS.green)}>
        <p className="text-[16px] leading-relaxed">{t.L('Nothing passes the warning limits in the next 3 days.', 'គ្មានអ្វីលើសកម្រិតព្រមានក្នុងរយៈពេល ៣ ថ្ងៃខាងមុខទេ។')}</p>
        <p className="mt-1 text-[13px] text-fg2">{note}</p>
      </Shell>
    );
  }

  const top = status.alerts[0];
  return (
    <>
      <Shell
        id={`${home.communeCode}-${home.scenario}-${top.type}-${top.day}`}
        level={top.level}
        icon={<LevelIcon level={top.level} size={38} />}
        title={
          <>
            <span style={{ color: `var(--lvc-${top.level})` }}>{t.pick(LEVELS[top.level])}</span>
            <span className="block">{t.pick(ALERT_TITLE[top.type])}</span>
          </>
        }
      >
        <p className="text-[15px] font-semibold leading-relaxed">{alertWhen(top, days, reading?.updated, t)}</p>
        <p className="text-[16px] leading-relaxed">{alertText(top, t)}</p>
        {status.incomplete && <p className="mt-1.5 text-[14px] font-semibold">{t.L('Some data is missing, so there may be other warnings.', 'ទិន្នន័យខ្លះបាត់ ដូច្នេះអាចមានការព្រមានផ្សេងទៀត។')}</p>}
        <p className="mt-1 text-[13px] text-fg2">{note}</p>
        {status.alerts.length > 1 && (
          <button type="button" onClick={() => setOpen(true)} className="v2-press -mx-2 mt-1 flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold">
            {t.L(`See all ${status.alerts.length} warnings`, `មើលការព្រមានទាំង ${t.digits(status.alerts.length)}`)}
            <IconChevronRight size={18} />
          </button>
        )}
      </Shell>
      <WarningsSheet open={open} onClose={() => setOpen(false)} alerts={status.alerts} days={days} readingTime={reading?.updated} note={note} />
    </>
  );
}

function Shell({ id, level, icon, title, children }: { id: string; level: Level | null; icon: ReactNode; title: ReactNode; children?: ReactNode }) {
  const reduce = useReducedMotion();
  const animate = level !== null && level !== 'green' && !arrived.has(id);
  return (
    <motion.section
      key={id}
      role="status"
      initial={animate ? { opacity: 0, y: reduce ? 0 : 22, scale: reduce ? 1 : 0.97 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? { duration: 0.2 } : { type: 'spring', bounce: 0.12, duration: 0.55 }}
      onAnimationComplete={() => arrived.add(id)}
      className="flex gap-3.5 rounded-[22px] p-4 shadow-[var(--c-shadow)] sm:p-5"
      style={{ background: level ? `var(--lvb-${level})` : 'var(--c-card)' }}
    >
      <span className="mt-1 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[20px] font-semibold leading-[1.5]">{title}</h2>
        {children}
      </div>
    </motion.section>
  );
}
