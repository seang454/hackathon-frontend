'use client';
import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';
import { adviceAlert, adviceFor, AUDIENCE_ORDER, AUDIENCES } from '@/lib/domain/advice';
import { Segmented } from '@/components/ui/Segmented';
import { AnimatedTabPanel } from '@/components/motion';
import { IconChevronRight } from '@/components/ui/Icons';
import type { WeatherState } from '@/providers/WeatherProvider';
import { SolidCard, LoadingLines } from '@/components/ui/SolidCard';

/** Safety advice for one group of people, from the same advice library as version 1. */
export function WhatToDo({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { status, audience, setAudience } = home;

  let text: string | null = null;
  if (status.kind === 'missing') {
    text = t.L('Without the data we can’t say what is safe. Check with your commune office or the radio before you farm, fish or travel.', 'បើគ្មានទិន្នន័យ យើងមិនអាចប្រាប់ថាមានសុវត្ថិភាពឬទេ។ សូមសួរសាលាឃុំ ឬស្ដាប់វិទ្យុ មុនពេលទៅធ្វើស្រែ នេសាទ ឬធ្វើដំណើរ។');
  } else if (status.kind === 'clear') {
    text = t.pick(adviceFor(undefined, audience));
  } else if (status.kind === 'warning') {
    text = t.pick(adviceFor(adviceAlert(status.alerts), audience));
  }

  return (
    <SolidCard title={t.L('What to do', 'អ្វីដែលត្រូវធ្វើ')}>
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
          <AnimatedTabPanel
            activeKey={audience}
            index={Math.max(0, AUDIENCE_ORDER.indexOf(audience))}
            animateHeight={false}
          >
            <p className="max-w-[62ch] text-[17px] leading-[1.75]">{text}</p>
          </AnimatedTabPanel>
        )}
      </div>
      <Link href="/advice" className="v2-press -mx-2 mt-1 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold text-accent">
        {t.L('More advice, and share the alert', 'ដំបូន្មានបន្ថែម និងចែករំលែក')}
        <IconChevronRight size={18} />
      </Link>
    </SolidCard>
  );
}
