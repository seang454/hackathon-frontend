'use client';
import { useMemo, useState } from 'react';
import { env } from '@/config/env';
import { useCommune, useForecast, useReadings } from '@/hooks/useWeatherData';
import { forecastAlerts, levelOf, nowAlerts, sortAlerts } from '@/lib/domain/rules';
import type { Scenario } from '@/types/api';
import type { Audience, MapMode } from '@/types/domain';

/** All page state in one place: the selected commune, drill scenario, audience and map mode,
 *  plus the data and warnings derived from them. */
export function useDashboard() {
  const [communeCode, setCommuneCode] = useState<string>(env.defaultCommune);
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [audience, setAudience] = useState<Audience>('farmer');
  const [mapMode, setMapMode] = useState<MapMode>('province');

  const commune = useCommune(communeCode);
  const forecast = useForecast(communeCode, scenario);
  const readings = useReadings();

  const provinceCode = communeCode.slice(0, 2);
  const reading = readings.data?.data[provinceCode];
  const days = useMemo(() => forecast.data?.data ?? [], [forecast.data]);
  const alerts = useMemo(() => sortAlerts([...nowAlerts(reading), ...forecastAlerts(days)]), [reading, days]);

  return {
    communeCode,
    provinceCode,
    selectCommune: (code: string) => setCommuneCode(code),
    scenario,
    setScenario,
    drill: scenario !== 'normal',
    audience,
    setAudience,
    mapMode,
    setMapMode,
    commune,
    forecast,
    readings,
    reading,
    days,
    alerts,
    top: alerts[0],
    level: levelOf(alerts),
  };
}

export type DashboardState = ReturnType<typeof useDashboard>;
