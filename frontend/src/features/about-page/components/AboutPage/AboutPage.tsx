'use client';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { SolidCard } from '@/components/ui/SolidCard';
import { DrillPicker } from '@/features/settings';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { DataChecks } from '../DataChecks';
import { ReadingAge } from '../ReadingAge';
import { SourceList } from '../SourceList';
import { WhatIsReal } from '../WhatIsReal';

/** What the numbers are, how old they are, where they come from, and practice drills. */
export function AboutPage() {
  const { t } = useLanguage();
  const { drill } = useWeather();
  return (
    <>
      <PageHeader title={t.L('About the data', 'អំពីទិន្នន័យ')}>{t.L('Where the live weather, agricultural, and AI data come from.', 'ប្រភពទិន្នន័យអាកាសធាតុ កសិកម្ម និង AI ផ្ទាល់។')}</PageHeader>
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-5">
        <div className="grid min-w-0 content-start gap-3 lg:gap-5">
          <ReadingAge />
          <DataChecks />
          <SolidCard title={t.L('Storm and heat drills', 'សមយុទ្ធព្យុះ និងកម្ដៅ')}>
            <DrillPicker />
            {drill && (
              <Link href="/" className="v2-press mt-3 flex min-h-12 items-center justify-center rounded-2xl bg-accent text-[16px] font-semibold text-on-accent">{t.L('See the drill on Home', 'មើលសមយុទ្ធនៅទំព័រដើម')}</Link>
            )}
          </SolidCard>
        </div>
        <div className="grid min-w-0 content-start gap-3 lg:gap-5">
          <WhatIsReal />
          <SourceList />
        </div>
      </div>
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1 text-[13px] leading-relaxed text-fg2">
        <p>{t.L('Student prototype for the Open Data and AI hackathon. Nothing here is an official warning.', 'គំរូរបស់និស្សិតសម្រាប់ Hackathon។ នេះមិនមែនជាការព្រមានផ្លូវការទេ។')}</p>
        <Link href="/classic" prefetch={false} className="inline-flex min-h-11 items-center font-medium text-fg underline underline-offset-4">{t.L('Open version 1', 'បើកកំណែទី ១')}</Link>
      </footer>
    </>
  );
}
