'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useCommuneMap, useProvinceMap } from '@/hooks/useWeatherData';
import { repository } from '@/lib/api/repository';
import { Card } from '@/components/ui/Card';
import { ErrorState, Skeleton, SourceTag } from '@/components/ui/States';
import { IconMap } from '@/components/ui/Icons';
import { LevelIcon } from '@/components/ui/LevelIcon';
import { LEVEL_ORDER, LEVELS } from '@/lib/domain/levels';
import { LocationSelector } from '@/features/location';
import type { CommuneDetail, Reading } from '@/types/api';
import type { MapMode } from '@/types/domain';
import { MapView } from '../MapView';

interface Props {
  commune: CommuneDetail | undefined;
  readings: Record<string, Reading> | undefined;
  mode: MapMode;
  setMode: (m: MapMode) => void;
  onPick: (code: string) => void;
}

/** Location pickers + the map, in one card. */
export function MapCard({ commune, readings, mode, setMode, onPick }: Props) {
  const { t } = useLanguage();
  const map = useProvinceMap();
  const communeMap = useCommuneMap(commune?.provinceCode ?? null);

  const pickProvince = async (code: string) => {
    const res = await repository.communes({ province: code });
    if (res.data[0]) onPick(res.data[0].code);
    setMode('province');
  };

  return (
    <Card
      id="map"
      icon={<IconMap size={19} />}
      title={t.L('Choose your commune', 'ជ្រើសរើសឃុំ សង្កាត់របស់អ្នក')}
      subtitle={t.L('Pick from the lists, or tap the map.', 'ជ្រើសពីបញ្ជី ឬចុចលើផែនទី។')}
      action={
        <div role="group" aria-label={t.L('Map view', 'ទិដ្ឋភាពផែនទី')} className="flex shrink-0 rounded-full bg-sky-50 p-1 text-sm font-semibold">
          {(['country', 'province'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full px-3 py-1 transition-colors ${mode === m ? 'bg-white text-navy-900 shadow-sm' : 'text-muted hover:text-navy-900'}`}
            >
              {m === 'country' ? t.L('Cambodia', 'កម្ពុជា') : t.L('Province', 'ខេត្ត')}
            </button>
          ))}
        </div>
      }
    >
      <LocationSelector commune={commune} onPick={onPick} />
      <div className="mt-4">
        {map.error && !map.data ? (
          <ErrorState error={map.error} onRetry={map.retry} />
        ) : !map.data || !commune ? (
          <Skeleton className="aspect-[1000/835] w-full rounded-2xl" />
        ) : (
          <MapView
            map={map.data.data}
            communes={communeMap.data?.data}
            readings={readings}
            commune={commune}
            mode={mode}
            onPickCommune={onPick}
            onPickProvince={pickProvince}
          />
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        {LEVEL_ORDER.map((l) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <LevelIcon level={l} size={13} /> {t.pick(LEVELS[l])}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <SourceTag kind="snapshot" /> {t.L('Province colours: current conditions', 'ពណ៌ខេត្ត៖ ស្ថានភាពបច្ចុប្បន្ន')}
        </span>
        <span>{t.L('Dashed circle = approximate location', 'រង្វង់ដាច់ៗ = ទីតាំងប្រហាក់ប្រហែល')}</span>
      </div>
    </Card>
  );
}
