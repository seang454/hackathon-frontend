'use client';
import { useState } from 'react';
import { AppShell, type SheetName } from '@/components/layout/AppShell';
import { useLanguage } from '@/providers/LanguageProvider';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { Sky } from '@/features/sky';
import { useHome } from '../../hooks/useHome';
import { ForecastList } from '../ForecastList';
import { MapPreview } from '../MapPreview';
import { PlaceHeader } from '../PlaceHeader';
import { SavedReadings } from '../SavedReadings';
import { WarningCard } from '../WarningCard';
import { WhatToDo } from '../WhatToDo';
import s from './HomePage.module.css';

/** Version 2 Home. Order: location, warning, what to do, 3-day forecast, last readings. */
export function HomePage() {
  const { t } = useLanguage();
  const home = useHome();
  const [sheet, setSheet] = useState<SheetName>(null);
  const desktop = useMediaQuery('(min-width: 1024px)');

  return (
    <AppShell sheet={sheet} setSheet={setSheet}>
      <div className={s.page} data-drill={home.drill || undefined}>
        <Sky scene={home.scene} />
        <main id="main" className={s.main}>
          <PlaceHeader home={home} onChangePlace={() => setSheet('place')} />
          <div className={s.columns}>
            <div className="grid min-w-0 content-start gap-3 lg:gap-5">
              <WarningCard home={home} />
              <WhatToDo home={home} />
              <ForecastList home={home} />
            </div>
            <div className="grid min-w-0 content-start gap-3 lg:gap-5">
              {desktop && <MapPreview commune={home.commune} />}
              <SavedReadings home={home} />
            </div>
          </div>
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1 text-[13px] leading-relaxed text-fg2">
            <p>{home.previewing && <strong>{t.L('Sky preview is on. ', 'កំពុងសាកមើលមេឃ។ ')}</strong>}
              {t.L('Student prototype for the Open Data and AI hackathon. Nothing here is an official warning.', 'គំរូរបស់និស្សិតសម្រាប់ Hackathon។ នេះមិនមែនជាការព្រមានផ្លូវការទេ។')}</p>
            <button type="button" onClick={() => setSheet('drills')} className="v2-press -mx-2 min-h-11 rounded-xl px-2 font-medium text-fg underline underline-offset-4">
              {t.L('Storm and heat drills, for judges', 'សមយុទ្ធព្យុះ និងកម្ដៅ សម្រាប់គណៈកម្មការ')}
            </button>
          </footer>
        </main>
      </div>
    </AppShell>
  );
}
