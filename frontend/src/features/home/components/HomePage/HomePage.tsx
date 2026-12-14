'use client';
import { useShell } from '@/components/layout/AppShell';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { ForecastList } from '../ForecastList';
import { MapPreview } from '../MapPreview';
import { PlaceHeader } from '../PlaceHeader';
import { SavedReadings } from '../SavedReadings';
import { WarningCard } from '../WarningCard';
import { WhatToDo } from '../WhatToDo';

/** Version 2 Home. Order: location, warning, what to do, 3-day forecast, last readings. */
export function HomePage() {
  const { t } = useLanguage();
  const { openSheet } = useShell();
  const home = useWeather();
  const desktop = useMediaQuery('(min-width: 1024px)');

  return (
    <>
      <PlaceHeader home={home} onChangePlace={() => openSheet('place')} />
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-5">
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
        <p>
          {home.previewing && <strong>{t.L('Sky preview is on. ', 'កំពុងសាកមើលមេឃ។ ')}</strong>}
          {t.L('Student prototype for the Open Data and AI hackathon. Nothing here is an official warning.', 'គំរូរបស់និស្សិតសម្រាប់ Hackathon។ នេះមិនមែនជាការព្រមានផ្លូវការទេ។')}
        </p>
        <button type="button" onClick={() => openSheet('drills')} className="v2-press -mx-2 min-h-11 rounded-xl px-2 font-medium text-fg underline underline-offset-4">
          {t.L('Storm and heat drills, for judges', 'សមយុទ្ធព្យុះ និងកម្ដៅ សម្រាប់គណៈកម្មការ')}
        </button>
      </footer>
    </>
  );
}
