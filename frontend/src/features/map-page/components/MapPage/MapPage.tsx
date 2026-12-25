'use client';
import { provinceTitle } from '@/lib/domain/placeNames';
import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { useShell } from '@/components/layout/AppShell';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';
import { Segmented } from '@/components/ui/Segmented';
import { IconChevron, IconPin } from '@/components/ui/Icons';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { useCommuneForecasts, useCommuneMap, useProvinceForecasts, useProvinceMap } from '@/hooks/useWeatherData';
import { ageText } from '@/lib/domain/age';
import { countLevels, forecastLevel, readingLevel, type DayChoice } from '@/lib/domain/areaLevel';
import type { Level } from '@/types/domain';
import { AreaList } from '../AreaList';
import { CommuneSummary } from '../CommuneSummary';
import { LevelLegend } from '../LevelLegend';
import { MapCanvas, type Zoom } from '../MapCanvas';
import { ProvincesPage } from '@/features/provinces-page';

const LeafletMap = dynamic(() => import('../LeafletMap/LeafletMap'), { ssr: false });

type Source = 'forecast' | 'readings';
type MapStyle = 'vector' | 'street' | 'satellite';

/** Country, province, commune: one map that glides between them, coloured by warning level. */
export function MapPage() {
  const { t } = useLanguage();
  const { openSheet } = useShell();
  const { userPos } = useAppState();
  const wx = useWeather();
  const { commune, communeCode, setCommuneCode, scenario, drill, readings, reading, now } = wx;

  const asked = useSearchParams().get('province');
  const start = asked && /^\d{2}$/.test(asked) ? asked : null;
  const [zoom, setZoom] = useState<Zoom>(start ? 'province' : 'country');
  const [province, setProvince] = useState<string | null>(start);
  const [source, setSource] = useState<Source>('forecast');
  const [day, setDay] = useState<DayChoice>('all');
  const [hovered, setHovered] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>('street');

  // Picking another place in the search sheet moves the map there.
  const [lastCode, setLastCode] = useState(communeCode);
  if (communeCode !== lastCode) {
    setLastCode(communeCode);
    if (wx.ready && lastCode !== communeCode && zoom !== 'country') {
      setProvince(communeCode.slice(0, 2));
      setZoom('commune');
    }
  }

  const map = useProvinceMap();
  const shapes = useCommuneMap(province);
  const byProvince = useProvinceForecasts(scenario);
  const byCommune = useCommuneForecasts(province, scenario);
  const provinces = map.data?.data.provinces;
  const communes = shapes.fresh ? shapes.data?.data : undefined;
  const communeDays = byCommune.fresh ? byCommune.data?.data : undefined;
  const provinceDays = byProvince.fresh ? byProvince.data?.data : undefined;
  const readingOf = readings.data?.data;

  const provinceLevels = useMemo(() => {
    const out: Record<string, Level | null> = {};
    for (const p of provinces ?? []) out[p.code] = source === 'readings' ? readingLevel(readingOf?.[p.code]) : forecastLevel(provinceDays?.[p.code]?.worst, day);
    return out;
  }, [provinces, source, day, provinceDays, readingOf]);
  const communeLevels = useMemo(() => {
    const out: Record<string, Level | null> = {};
    for (const c of communes ?? []) out[c.code] = source === 'readings' ? readingLevel(readingOf?.[c.code.slice(0, 2)]) : forecastLevel(communeDays?.[c.code], day);
    return out;
  }, [communes, source, day, communeDays, readingOf]);

  const provinceShape = provinces?.find((p) => p.code === province);
  const inCountry = zoom === 'country';
  const loading = inCountry ? !byProvince.fresh && !byProvince.error : !byCommune.fresh && !byCommune.error;
  const failed = source === 'readings' ? (readings.error ? readings : null) : inCountry ? (byProvince.error ? byProvince : null) : byCommune.error ? byCommune : null;
  const areas = inCountry
    ? (provinces ?? []).map((p) => ({ code: p.code, en: p.en, kh: p.kh, level: provinceLevels[p.code] ?? null }))
    : (communes ?? []).map((c) => ({ code: c.code, en: c.en, kh: c.kh, level: communeLevels[c.code] ?? null }));

  const openProvince = (code: string) => {
    setProvince(code);
    setZoom('province');
    setHovered(null);
  };
  const openCommune = (code: string) => {
    setLastCode(code); // this change comes from the map itself
    setCommuneCode(code);
    setProvince(code.slice(0, 2));
    setZoom('commune');
    setHovered(null);
  };
  const back = () => setZoom(zoom === 'commune' ? 'province' : 'country');

  const thirdDay = wx.days?.[2]?.date;
  const note =
    source === 'readings'
      ? `${t.L('Province readings', 'ទិន្នន័យខេត្ត')}, ${reading && now !== null ? ageText(reading.updated, now, t) : t.L('age unknown', 'មិនដឹងអាយុ')}`
      : drill
        ? t.L('Drill numbers, not real', 'លេខសមយុទ្ធ មិនមែនពិត')
        : t.L('Forecast', 'ការព្យាករណ៍');

  const layers = (
    <div
      role="group"
      aria-label={t.L('Map layers', 'ស្រទាប់ផែនទី')}
      className="v2-glass pointer-events-auto flex items-center gap-1 rounded-2xl p-1 shadow-lg"
    >
      {(
        [
          { id: 'street', label: t.L('Map', 'ផែនទី') },
          { id: 'satellite', label: t.L('Satellite', 'ផ្កាយរណប') },
          { id: 'vector', label: t.L('Vector', 'វ៉ិចទ័រ') },
        ] as const
      ).map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => setMapStyle(opt.id)}
          aria-pressed={mapStyle === opt.id}
          className={`rounded-xl px-3 py-1.5 text-[13px] font-semibold transition ${
            mapStyle === opt.id
              ? 'bg-accent text-on-accent shadow-sm'
              : 'text-fg hover:bg-well'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <PageHeader title={t.L('Map', 'ផែនទី')}>{t.L('Tap a province, then a commune.', 'ចុចលើខេត្ត រួចចុចលើឃុំ សង្កាត់។')}</PageHeader>
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-5">
        <section className="glass-card flex flex-col overflow-hidden rounded-[26px]" aria-label={t.L('Map of warning levels', 'ផែនទីកម្រិតព្រមាន')}>
          <div className="grid gap-2 border-b border-hair p-3 sm:p-4">
            <Segmented
              label={t.L('Show', 'បង្ហាញ')}
              value={source}
              onChange={setSource}
              options={[
                { value: 'forecast', label: t.L('Forecast', 'ការព្យាករណ៍') },
                { value: 'readings', label: t.L('Province readings', 'ទិន្នន័យខេត្ត') },
              ]}
            />
            {source === 'forecast' ? (
              <Segmented
                label={t.L('Days', 'ថ្ងៃ')}
                value={String(day)}
                onChange={(v) => setDay(v === 'all' ? 'all' : (Number(v) as DayChoice))}
                options={[
                  { value: 'all', label: t.L('3 days', '៣ ថ្ងៃ') },
                  { value: '0', label: t.L('Today', 'ថ្ងៃនេះ') },
                  { value: '1', label: t.L('Tomorrow', 'ស្អែក') },
                  { value: '2', label: thirdDay ? t.L(t.weekday(thirdDay), 'ខានស្អែក') : t.L('Day 3', 'ខានស្អែក') },
                ]}
              />
            ) : (
              <p className="flex min-h-12 items-center text-[14px] leading-snug text-fg2">{t.L('One live reading covers the whole province.', 'លេខវាស់ផ្ទាល់មួយសម្រាប់ខេត្តទាំងមូល។')}</p>
            )}
          </div>

          <div className="relative isolate h-[min(58svh,440px)] min-h-[320px] overflow-hidden bg-[var(--map-water)]/45 lg:h-[580px]">
            {map.data ? (
              mapStyle === 'vector' ? (
                <MapCanvas
                  map={map.data.data}
                  communes={communes}
                  provinceLevels={provinceLevels}
                  communeLevels={communeLevels}
                  zoom={zoom}
                  province={province}
                  selected={commune}
                  hovered={hovered}
                  onProvince={openProvince}
                  onCommune={openCommune}
                />
              ) : (
                <LeafletMap
                  mode={mapStyle}
                  provinces={map.data.data.provinces}
                  communes={communes}
                  provinceLevels={provinceLevels}
                  communeLevels={communeLevels}
                  zoom={zoom}
                  province={province}
                  selected={commune}
                  userPos={userPos}
                  hovered={hovered}
                  onProvince={openProvince}
                  onCommune={openCommune}
                />
              )
            ) : (
              <div className="grid h-full place-items-center p-6">
                {map.error ? (
                  <MissingNote text={t.L('The map did not load.', 'មិនអាចបើកផែនទីបានទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={map.retry} />
                ) : (
                  <p role="status" className="text-[15px]">{t.L('Loading the map…', 'កំពុងបើកផែនទី…')}</p>
                )}
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] flex items-start justify-between gap-2">
              {!inCountry ? (
                <button type="button" onClick={back} className="v2-glass v2-press pointer-events-auto flex min-h-11 max-w-[75%] items-center gap-1.5 rounded-2xl pl-2.5 pr-4 text-left text-[15px] font-semibold text-fg">
                  <IconChevron size={18} className="shrink-0 rotate-90" />
                  <span className="truncate">{zoom === 'commune' && provinceShape ? t.pick(provinceShape) : t.L('Cambodia', 'កម្ពុជា')}</span>
                </button>
              ) : (
                <span />
              )}
              {zoom !== 'commune' && commune && (
                <button type="button" onClick={() => openCommune(commune.code)} className={`v2-glass v2-press pointer-events-auto flex min-h-11 items-center gap-1.5 rounded-2xl px-3.5 text-[14px] font-semibold text-fg ${mapStyle !== 'vector' ? 'mr-10' : ''}`}>
                  <IconPin size={17} /> {t.L('My commune', 'ឃុំរបស់ខ្ញុំ')}
                </button>
              )}
            </div>
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] flex flex-wrap items-end justify-between gap-2">
              <p className="v2-glass pointer-events-auto max-w-[60%] rounded-xl px-3 py-1.5 text-[13px] font-semibold leading-snug text-fg">{note}</p>
              <div className="hidden lg:block">{layers}</div>
            </div>
          </div>
          {/* On a phone the bottom bar would cover these buttons inside the map. */}
          <div className="flex justify-center border-t border-hair p-3 lg:hidden">{layers}</div>
        </section>

        <div className="grid min-w-0 content-start gap-3 lg:gap-5">
          <SolidCard title={inCountry ? t.L('Cambodia', 'កម្ពុជា') : zoom === 'commune' && commune ? t.pick(commune) : provinceShape ? t.pick(provinceShape) : '…'}>
            {zoom === 'commune' && commune && <CommuneSummary commune={commune} days={communeDays?.[commune.code]} />}
            {failed ? (
              <MissingNote
                text={t.L('The warning levels are missing. Grey stripes on the map mean no data, not “safe”.', 'គ្មានទិន្នន័យកម្រិតព្រមាន។ ឆ្នូតពណ៌ប្រផេះលើផែនទីមានន័យថាគ្មានទិន្នន័យ មិនមែនមានសុវត្ថិភាពទេ។')}
                action={t.L('Try again', 'សាកម្ដងទៀត')}
                onRetry={failed.retry}
              />
            ) : null}
            <div className={zoom === 'commune' ? 'mt-3 border-t border-hair pt-3' : failed ? 'mt-3' : ''}>
              <LevelLegend
                shapes={!inCountry}
                counts={loading && source === 'forecast' ? null : countLevels(areas.map((a) => a.level))}
                of={inCountry ? t.L('Number of provinces. Each uses a provincial forecast point.', 'ចំនួនខេត្ត។ ទិន្នន័យតាមខេត្ត។') : t.L(`Number of communes in ${provinceShape?.en ?? ''}`, `ចំនួនឃុំ សង្កាត់ក្នុង${provinceShape ? provinceTitle(provinceShape).kh : ''}`)}
              />
            </div>
          </SolidCard>
          <SolidCard title={inCountry ? t.L('Provinces', 'ខេត្ត') : t.L('Communes', 'ឃុំ សង្កាត់')} note={t.L('Most serious first', 'ធ្ងន់ធ្ងរមុន')}>
            {areas.length ? (
              <AreaList key={inCountry ? 'country' : province} areas={areas} onPick={inCountry ? openProvince : openCommune} onHover={setHovered} />
            ) : shapes.error || map.error ? (
              <MissingNote text={t.L('The list did not load.', 'មិនអាចបើកបញ្ជីបានទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={map.error ? map.retry : shapes.retry} />
            ) : (
              <LoadingLines label={t.L('Loading…', 'កំពុងបើក…')} />
            )}
            <button type="button" onClick={() => openSheet('place')} className="v2-press mt-2 min-h-12 w-full rounded-2xl bg-well text-[15px] font-semibold">
              {t.L('Search by name', 'ស្វែងរកតាមឈ្មោះ')}
            </button>
          </SolidCard>
        </div>
      </div>

      <ProvincesPage embedded />
    </>
  );
}
