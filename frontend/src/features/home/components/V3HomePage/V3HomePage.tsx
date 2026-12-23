'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useShell } from '@/components/layout/AppShell';
import { IconPin } from '@/components/ui/Icons';
import { Sheet } from '@/components/ui/Sheet';
import { SkyText } from '@/features/sky';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { MapPreview } from '../MapPreview';
import { WarningCard } from '../WarningCard';
import { WhatToDo } from '../WhatToDo';
import { V3ForecastCard } from './V3ForecastCard';
import { V3HourlyCard } from './V3HourlyCard';
import { V3SavedReadingsCard } from './V3SavedReadingsCard';
import { V3TodayCard } from './V3TodayCard';

/** Version 3 Home: compact place header, Hero Today card, warning, hourly strip, advice, 3-day forecast, and readings. */
export function V3HomePage() {
  const { t, lang } = useLanguage();
  const { openSheet } = useShell();
  const home = useWeather();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const reduce = useReducedMotion();
  const c = home.commune;
  const [clockNow, setClockNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setClockNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const liveTimeText = clockNow
    ? new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-US', {
        timeZone: 'Asia/Phnom_Penh',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: lang !== 'kh',
      }).format(clockNow)
    : null;

  const liveDateText = clockNow
    ? new Intl.DateTimeFormat(lang === 'kh' ? 'km-KH' : 'en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }).format(clockNow)
    : null;

  const subtitle = c
    ? t.pick(c.district) === t.pick(c.province)
      ? t.L(`${c.province.en} province`, `ខេត្ត${c.province.kh}`)
      : `${t.pick(c.district)}, ${t.pick(c.province)}`
    : ' ';

  return (
    <>
      <Sheet
        open={home.showLocationPrompt}
        onClose={home.dismissLocationPrompt}
        title={t.L('Use your current location?', 'ប្រើទីតាំងបច្ចុប្បន្នរបស់អ្នក?')}
      >
        <p className="text-[15px] leading-relaxed text-fg2">
          {t.L(
            'Allow location access to find your commune and show your local weather.',
            'អនុញ្ញាតឱ្យប្រើទីតាំង ដើម្បីរកឃុំ ឬសង្កាត់របស់អ្នក និងបង្ហាញអាកាសធាតុក្នុងតំបន់។',
          )}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            data-autofocus
            onClick={home.dismissLocationPrompt}
            className="v2-press min-h-11 rounded-xl border border-hair px-4 font-semibold hover:bg-well"
          >
            {t.L('Not now', 'ពេលក្រោយ')}
          </button>
          <button
            type="button"
            onClick={home.allowLocation}
            className="v2-press min-h-11 rounded-xl bg-accent px-4 font-semibold text-on-accent"
          >
            {t.L('Allow location', 'អនុញ្ញាតឱ្យប្រើទីតាំង')}
          </button>
        </div>
      </Sheet>

      <SkyText
        scene={home.scene}
        className="px-1 pb-4 pt-[var(--head)] lg:pb-5"
        label={t.L('Your place', 'ទីតាំងរបស់អ្នក')}
      >
        <div className="flex items-center justify-between gap-3">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={c?.code ?? 'none'}
              className="min-w-0"
              initial={{ opacity: 0, y: reduce ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -6 }}
              transition={reduce ? { duration: 0.15 } : { type: 'spring', bounce: 0, duration: 0.35 }}
            >
              <h1 className="truncate text-[24px] font-semibold leading-snug tracking-[-0.01em] lg:text-[32px]">
                {c
                  ? t.pick(c)
                  : home.communeError
                    ? t.L('Place not loaded', 'មិនអាចបើកទីតាំងបាន')
                    : t.L('Loading your place…', 'កំពុងបើកទីតាំង…')}
              </h1>
              <p className="truncate text-[15px] font-medium leading-relaxed lg:text-[16px]">{subtitle}</p>
            </motion.div>
          </AnimatePresence>

          <div className="flex shrink-0 items-center gap-2">
            {liveTimeText && (
              <div
                aria-live="off"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface/90 px-3.5 text-fg shadow-[var(--c-shadow)] backdrop-blur-md [text-shadow:none]"
              >
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
                <span className="text-[14px] font-semibold tabular-nums">{liveTimeText}</span>
                {liveDateText && (
                  <span className="hidden text-[12.5px] font-medium text-fg2 sm:inline">
                    · {liveDateText}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={home.communeError ? home.retryCommune : () => openSheet('place')}
              className="v2-press inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface px-4 text-[14px] font-semibold text-fg shadow-[var(--c-shadow)] [text-shadow:none]"
            >
              {!home.communeError && <IconPin size={17} />}
              {home.communeError ? t.L('Try again', 'សាកម្ដងទៀត') : t.L('Change', 'ប្ដូរទីតាំង')}
            </button>
          </div>
        </div>
      </SkyText>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-5">
        <div className="grid min-w-0 content-start gap-4 lg:gap-5">
          <V3TodayCard home={home} />
          <WarningCard home={home} />
          <V3HourlyCard home={home} />
          <WhatToDo home={home} />
        </div>

        <div className="grid min-w-0 content-start gap-4 lg:gap-5">
          <V3ForecastCard home={home} />
          {desktop && <MapPreview commune={home.commune} />}
          <V3SavedReadingsCard home={home} />
        </div>
      </div>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 text-[13px] leading-relaxed text-fg2">
        <p>
          {home.previewing && <strong>{t.L('Sky preview is on. ', 'កំពុងសាកមើលមេឃ។ ')}</strong>}
          {t.L(
            'Student prototype for the Open Data and AI hackathon. Nothing here is an official warning.',
            'គំរូរបស់និស្សិតសម្រាប់ Hackathon។ នេះមិនមែនជាការព្រមានផ្លូវការទេ។',
          )}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => openSheet('drills')}
            className="v2-press -mx-1 min-h-10 rounded-xl px-1 font-medium text-accent underline underline-offset-4"
          >
            {t.L('Storm and heat drills, for judges', 'សមយុទ្ធព្យុះ និងកម្ដៅ សម្រាប់គណៈកម្មការ')}
          </button>
        </div>
      </footer>
    </>
  );
}
