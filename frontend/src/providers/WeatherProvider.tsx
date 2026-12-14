'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useCommune, useForecast, useReadings } from '@/hooks/useWeatherData';
import { useNow } from '@/hooks/useNow';
import { useAppState } from '@/providers/AppStateProvider';
import { dayCondition, isCompleteDay } from '@/lib/domain/condition';
import { warningStatus } from '@/lib/domain/warningStatus';
import { previewScene, skyTimeAt, type Scene } from '@/features/sky';

/** Weather for the chosen commune, shared by every version 2 page.
 *  Data left over from the previous commune or drill is never used. */
function useWeatherState() {
  const app = useAppState();
  const code = app.ready ? app.communeCode : null;
  const now = useNow();
  const commune = useCommune(code);
  const forecast = useForecast(code, app.scenario);
  const readings = useReadings();

  const days = forecast.fresh ? forecast.data?.data : undefined;
  const reading = readings.data?.data[app.communeCode.slice(0, 2)];
  const forecastLoading = !app.ready || (!forecast.fresh && !forecast.error);
  const readingsLoading = !readings.fresh && !readings.error;

  const status = useMemo(() => warningStatus({ days, forecastLoading, reading, readingsLoading }), [days, forecastLoading, reading, readingsLoading]);

  const [preview, setPreview] = useState<Partial<Scene>>({});
  useEffect(() => setPreview(previewScene(window.location.search)), []);

  const today = days?.[0];
  const condition = isCompleteDay(today) ? dayCondition(today) : null;
  // The sky follows today's sample forecast and Cambodia's clock, never the saved readings.
  const weather = preview.weather ?? condition?.sky ?? 'unknown';
  const time = preview.time ?? (now === null ? 'day' : skyTimeAt(now));
  const scene = useMemo<Scene>(() => ({ weather, time }), [weather, time]);

  return {
    ...app,
    drill: app.scenario !== 'normal',
    now,
    commune: commune.fresh ? commune.data?.data : undefined,
    communeError: commune.fresh ? null : commune.error,
    retryCommune: commune.retry,
    forecast,
    days,
    forecastLoading,
    today,
    condition,
    reading,
    readings,
    readingsLoading,
    status,
    scene,
    previewing: !!(preview.weather || preview.time),
  };
}

export type WeatherState = ReturnType<typeof useWeatherState>;

const Ctx = createContext<WeatherState | null>(null);

export function WeatherProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useWeatherState()}>{children}</Ctx.Provider>;
}

export function useWeather() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useWeather must be used inside WeatherProvider');
  return ctx;
}
