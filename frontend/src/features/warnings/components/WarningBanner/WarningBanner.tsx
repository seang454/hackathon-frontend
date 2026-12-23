'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { LEVELS } from '@/lib/domain/levels';
import { ALERT_TITLE, alertMessage, noWarningMessage } from '@/lib/domain/rules';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { WarningBadge } from '@/components/ui/WarningBadge';
import { SourceTag } from '@/components/ui/States';
import { IconBell, IconChevron } from '@/components/ui/Icons';
import type { ForecastDay } from '@/types/api';
import type { Alert, Level } from '@/types/domain';

interface Props {
  alerts: Alert[];
  level: Level;
  days: ForecastDay[];
  place: string;
  drill: boolean;
  loading: boolean;
  /** True when the forecast or readings failed to load: never claim "no warnings" then. */
  unavailable: boolean;
}

/** The "Local warnings" card as a notification strip under the navbar. Click to drop down the full list. */
export function WarningBanner({ alerts, level, days, place, drill, loading, unavailable }: Props) {
  const { t, lang } = useLanguage();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const info = unavailable ? { ...LEVELS.green, color: '#5b6b79', tint: '#f3efe7' } : LEVELS[level];
  const top = alerts[0];

  // Escape closes and returns focus; clicking outside closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const dayLabel = (a: Alert) => (a.day < 0 ? t.L('Now', 'ពេលនេះ') : days[a.day] ? t.date(days[a.day].date) : t.dayWord(a.day));
  const summary = unavailable
    ? t.L('Warnings unavailable: cannot reach the data service', 'មិនអាចបង្ហាញការព្រមានបានទេ៖ មិនអាចភ្ជាប់ទៅសេវាទិន្នន័យ')
    : loading
    ? t.L('Checking warnings…', 'កំពុងពិនិត្យការព្រមាន…')
    : top
      ? `${t.pick(ALERT_TITLE[top.type])} · ${dayLabel(top)}`
      : noWarningMessage(lang);

  return (
    <div ref={rootRef} className="sticky top-16 z-30">
      <div className="border-b" style={{ background: info.tint, borderColor: `${info.color}40` }}>
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-12 w-full items-center gap-3 py-2 text-left"
          >
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-white shadow-sm" style={{ color: info.color }}>
              <IconBell size={18} />
              {alerts.length > 0 && (
                <motion.span
                  key={alerts.length}
                  initial={reduce ? false : { scale: 0.4 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold leading-[18px] text-white"
                  style={{ background: info.color }}
                  aria-hidden="true"
                >
                  {t.digits(alerts.length)}
                </motion.span>
              )}
            </span>
            <span className="sr-only">
              {t.L(`${alerts.length} warnings.`, `ការព្រមាន ${t.digits(alerts.length)}។`)}
            </span>
            {drill && <SourceTag kind="drill" />}
            {!unavailable && (
              <span className="hidden sm:inline-flex">
                <WarningBadge level={level} size="sm" onDark />
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-[15px]" style={{ color: level === 'yellow' ? '#4a3800' : '#14212e' }}>
              <span className={unavailable ? 'hidden' : 'sm:hidden'}>
                <LevelIcon level={level} size={14} className="mr-1.5 inline align-[-2px]" />
              </span>
              {summary}
            </span>
            <span className="hidden text-xs text-muted md:inline">{place}</span>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-navy-900">
              <span className="hidden sm:inline">{open ? t.L('Close', 'បិទ') : t.L('View all', 'មើលទាំងអស់')}</span>
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: reduce ? 0 : 0.24 }} className="grid">
                <IconChevron size={16} />
              </motion.span>
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-label={t.L('Local warnings', 'ការព្រមានក្នុងតំបន់')}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-full overflow-hidden"
          >
            <div className="mx-auto max-w-[1440px] px-2 pt-2 sm:px-6">
              <div className="ml-auto max-w-2xl rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-pop)] sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-navy-900">
                    {t.L('Local warnings', 'ការព្រមានក្នុងតំបន់')} · <span className="font-normal text-muted">{place}</span>
                  </h2>
                  <span className="flex gap-1.5">
                    {drill ? <SourceTag kind="drill" /> : <SourceTag kind="sample" />}
                  </span>
                </div>

                {drill && (
                  <p className="mb-3 rounded-lg bg-lv-red px-3 py-2 text-sm font-semibold text-white">
                    {t.L('DRILL, NOT REAL. These numbers are for practice only.', 'សមយុទ្ធ មិនមែនពិត។ លេខទាំងនេះសម្រាប់ហាត់សមប៉ុណ្ណោះ។')}
                  </p>
                )}

                {unavailable ? (
                  <p className="rounded-xl bg-tint-red p-3 text-sm text-[#8c1323]">
                    {t.L('Warnings cannot be shown because the data service is not answering. This does not mean there is no danger.', 'មិនអាចបង្ហាញការព្រមានបានទេ ព្រោះសេវាទិន្នន័យមិនឆ្លើយតប។ នេះមិនមានន័យថាគ្មានគ្រោះថ្នាក់ទេ។')}
                  </p>
                ) : alerts.length === 0 ? (
                  <p className="flex items-center gap-2 rounded-xl bg-tint-green p-3 text-sm text-[#1e5c3a]">
                    <LevelIcon level="green" /> {noWarningMessage(lang)}
                  </p>
                ) : (
                  <ul className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
                    {alerts.map((a, i) => (
                      <motion.li
                        key={`${a.type}-${a.day}`}
                        initial={reduce ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: reduce ? 0 : 0.05 * i + 0.08 }}
                        className="flex gap-3 rounded-xl border p-3"
                        style={{ borderColor: `${LEVELS[a.level].color}55`, background: `${LEVELS[a.level].tint}` }}
                      >
                        <LevelIcon level={a.level} size={22} className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-ink">
                            {t.pick(ALERT_TITLE[a.type])}
                            <span className="font-normal text-muted">· {dayLabel(a)}</span>
                            <span className="text-xs font-semibold" style={{ color: a.level === 'yellow' ? '#4a3800' : LEVELS[a.level].color }}>
                              {t.pick(LEVELS[a.level])}
                            </span>
                          </p>
                          <p className="mt-0.5 text-sm text-ink/85">{alertMessage(a, lang)}</p>
                          <p className="mt-1 text-xs text-muted">
                            {a.day < 0 ? t.L('From the DataEF snapshot', 'ពីទិន្នន័យ DataEF ដែលបានរក្សាទុក') : drill ? t.L('From drill numbers', 'ពីលេខសមយុទ្ធ') : t.L('From the model forecast', 'ពីការព្យាករណ៍តាមម៉ូដែល')}
                          </p>
                        </div>
                      </motion.li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 text-xs text-muted">
                  {t.L(
                    'Draft thresholds, to be agreed with the Department of Meteorology. Experimental, not an official warning.',
                    'កម្រិតព្រាង ដែលត្រូវឯកភាពជាមួយនាយកដ្ឋានឧតុនិយម។ មិនមែនការព្រមានផ្លូវការទេ។',
                  )}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
