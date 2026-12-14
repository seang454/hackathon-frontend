'use client';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { adviceFor, AUDIENCE_ORDER, AUDIENCES } from '@/lib/domain/advice';
import { alertText } from '@/lib/domain/warningStatus';
import { Segmented } from '@/components/ui/Segmented';
import { IconChevronRight } from '@/components/ui/Icons';
import type { HomeState } from '../../hooks/useHome';
import { HomeCard, LoadingLines } from '../HomeCard';

/** Safety advice for one group of people, from the same advice library as version 1. */
export function WhatToDo({ home }: { home: HomeState }) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const { status, audience, setAudience } = home;

  let text: string | null = null;
  if (status.kind === 'missing') {
    text = t.L('Without the data we can’t say what is safe. Check with your commune office or the radio before you farm, fish or travel.', 'បើគ្មានទិន្នន័យ យើងមិនអាចប្រាប់ថាមានសុវត្ថិភាពឬទេ។ សូមសួរសាលាឃុំ ឬស្ដាប់វិទ្យុ មុនពេលទៅធ្វើស្រែ នេសាទ ឬធ្វើដំណើរ។');
  } else if (status.kind === 'clear') {
    text = t.pick(adviceFor(undefined, audience));
  } else if (status.kind === 'warning') {
    const top = status.alerts[0];
    const advice = adviceFor(top, audience);
    // The library has no tip for some pairs (bad air for farmers) and falls back to "good weather".
    // During a warning that would be wrong, so use the warning's own instructions.
    text = advice.en === adviceFor(undefined, audience).en ? alertText(top, t) : t.pick(advice);
  }

  return (
    <HomeCard title={t.L('What to do', 'អ្វីដែលត្រូវធ្វើ')}>
      <Segmented
        label={t.L('Who is this for?', 'សម្រាប់អ្នកណា?')}
        value={audience}
        onChange={setAudience}
        options={AUDIENCE_ORDER.map((a) => ({ value: a, label: t.pick(AUDIENCES[a]) }))}
      />
      <div className="mt-3 min-h-[150px] lg:min-h-[90px]" aria-live="polite">
        {text === null ? (
          <LoadingLines lines={1} label={t.L('Loading advice…', 'កំពុងបើកដំបូន្មាន…')} />
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={text}
              className="max-w-[62ch] text-[17px] leading-[1.75]"
              initial={{ opacity: 0, y: reduce ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0.15 } : { type: 'spring', bounce: 0, duration: 0.35 }}
            >
              {text}
            </motion.p>
          </AnimatePresence>
        )}
      </div>
      <Link href="/classic#advice" prefetch={false} className="v2-press -mx-2 mt-1 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold text-accent">
        {t.L('More advice, and share the alert', 'ដំបូន្មានបន្ថែម និងចែករំលែក')}
        <IconChevronRight size={18} />
      </Link>
    </HomeCard>
  );
}
