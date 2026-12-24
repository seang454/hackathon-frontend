'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileTabs } from '@/components/layout/MobileTabs';
import { Footer } from '@/components/layout/Footer';
import { LanguageToggle } from '@/components/layout/LanguageToggle';
import { ErrorState } from '@/components/ui/States';
import { CommuneSearch } from '@/features/location';
import { DrillControls, DrillRibbon, WarningBanner } from '@/features/warnings';
import { Hero } from '@/features/forecast';
import { MapCard } from '@/features/map';
import { NowCard } from '@/features/conditions';
import { AdviceCard } from '@/features/advice';
import { SharePreview } from '@/features/share';
import { ProvinceTable } from '@/features/provinces';
import { DataCheckCard } from '@/features/data-check';
import { useDashboard } from '../../hooks/useDashboard';

/** The single-page dashboard. Layout follows the Figma desktop (1440) and mobile (390) frames. */
export function Dashboard() {
  const { t } = useLanguage();
  const s = useDashboard();
  const c = s.commune.data?.data;
  const place = c ? `${t.pick(c)} · ${t.pick(c.province)}` : '';

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded bg-white px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.L('Skip to content', 'រំលងទៅមាតិកា')}
      </a>
      {s.drill && <DrillRibbon />}
      <Navbar
        search={<CommuneSearch onPick={s.selectCommune} />}
        status={
          <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs text-sky-200 lg:inline-flex">
            <span className="size-1.5 rounded-full bg-lv-yellow" aria-hidden="true" />
            {t.L('Experimental advisories', 'ការណែនាំសាកល្បង')}
          </span>
        }
      />
      <WarningBanner alerts={s.alerts} level={s.level} days={s.days} place={place} drill={s.drill} loading={s.forecast.loading && !s.forecast.data}
        unavailable={(!!s.forecast.error && !s.forecast.data) || (!!s.readings.error && !s.readings.data)}
      />

      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 pb-24 pt-6 sm:px-6 md:pb-10">
        <Sidebar />
        <main id="main" className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <DrillControls scenario={s.scenario} onChange={s.setScenario} />
            <div className="md:hidden">
              <LanguageToggle />
            </div>
          </div>

          {s.commune.error && !c && <ErrorState error={s.commune.error} onRetry={s.commune.retry} />}

          <Hero
            commune={c}
            reading={s.reading}
            readingsAsOf={s.readings.data?.meta.asOf}
            forecast={s.forecast}
            top={s.top}
            level={s.level}
            drill={s.drill}
          />

          <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
            <MapCard commune={c} readings={s.readings.data?.data} mode={s.mapMode} setMode={s.setMapMode} onPick={s.selectCommune} />
            <div className="grid content-start gap-6">
              <NowCard reading={s.reading} provinceName={c ? t.pick(c.province) : ''} readings={s.readings} />
              <DataCheckCard />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <AdviceCard top={s.adviceTop} ready={!!s.forecast.data && !!s.reading} audience={s.audience} setAudience={s.setAudience} />
            <SharePreview commune={s.forecast.data && s.reading ? c : undefined} top={s.top} adviceTop={s.adviceTop} drill={s.drill} audience={s.audience} days={s.days} />
          </div>

          <ProvinceTable readings={s.readings} selected={s.provinceCode} onPick={s.selectCommune} />

          <Footer />
        </main>
      </div>
      <MobileTabs />
    </>
  );
}
