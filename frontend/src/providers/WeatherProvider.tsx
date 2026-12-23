'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { env } from '@/config/env';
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

  // Subscribe to backend real-time SSE weather stream (/api/v1/weather/stream)
  // so readings & forecasts refresh automatically whenever the server fetches new data.
  const [liveConnected, setLiveConnected] = useState(false);
  const refreshRef = useRef({ readings: readings.retry, forecast: forecast.retry });
  refreshRef.current = { readings: readings.retry, forecast: forecast.retry };

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    let source: EventSource | null = null;
    try {
      source = new EventSource(`${env.apiUrl}/weather/stream`);
      const onConnected = () => setLiveConnected(true);
      const onWeatherUpdate = () => {
        setLiveConnected(true);
        refreshRef.current.readings();
        refreshRef.current.forecast();
      };
      source.addEventListener('connected', onConnected);
      source.addEventListener('weather-update', onWeatherUpdate);
      source.addEventListener('weather', onWeatherUpdate);
      source.onmessage = onWeatherUpdate;
      source.onopen = onConnected;
      source.onerror = () => setLiveConnected(false);
    } catch {
      setLiveConnected(false);
    }
    const poll = setInterval(() => {
      refreshRef.current.readings();
      refreshRef.current.forecast();
    }, 300_000);
    return () => {
      clearInterval(poll);
      source?.close();
    };
  }, []);

  const today = days?.[0];
  const condition = isCompleteDay(today) ? dayCondition(today) : null;
  // The sky follows today's model forecast and Cambodia's clock, never the saved readings.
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
    liveConnected,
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
