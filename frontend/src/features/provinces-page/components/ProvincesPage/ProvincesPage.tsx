'use client';
import { useMemo } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { LoadingLines, MissingNote, SolidCard } from '@/components/ui/SolidCard';
import { useLanguage } from '@/providers/LanguageProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { useProvinceForecasts, useProvinces } from '@/hooks/useWeatherData';
import { buildRows } from '../../lib/rows';
import { ProvinceList } from '../ProvinceList';
import { ProvincesSummary } from '../ProvincesSummary';

/** A short answer first, then every province. */
export function ProvincesPage({ embedded = false }: { embedded?: boolean }) {
  const { t } = useLanguage();
  const { scenario, readings, readingsLoading } = useWeather();
  const provinces = useProvinces();
  const forecasts = useProvinceForecasts(scenario);
  const days = forecasts.fresh ? forecasts.data?.data : undefined;
  const rows = useMemo(() => buildRows(provinces.data?.data ?? [], days, readings.data?.data), [provinces.data, days, readings.data]);
  const waiting = (!forecasts.fresh && !forecasts.error) || readingsLoading;

  return (
    <>
      {embedded ? (
        <div className="mt-6 mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[20px] font-bold tracking-[-0.015em] text-fg">
            {t.L('All 25 Provinces', 'ខេត្ត រាជធានីទាំង ២៥')}
          </h2>
          <p className="text-[14px] text-fg2">
            {t.L('Live warnings and latest readings across Cambodia.', 'ការព្រមាន និងលេខវាស់ផ្ទាល់ទូទាំងប្រទេសកម្ពុជា។')}
          </p>
        </div>
      ) : (
        <PageHeader title={t.L('Provinces', 'ខេត្ត រាជធានី')}>{t.L('Warnings and last readings for all 25.', 'ការព្រមាន និងលេខវាស់ចុងក្រោយ ទាំង ២៥។')}</PageHeader>
      )}
      <div className="grid gap-3 lg:gap-5">
        {provinces.error && !provinces.data ? (
          <SolidCard title={t.L('Provinces', 'ខេត្ត')}>
            <MissingNote text={t.L('The province list is missing. The data service did not answer.', 'គ្មានបញ្ជីខេត្តទេ។ សេវាទិន្នន័យមិនឆ្លើយតប។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={provinces.retry} />
          </SolidCard>
        ) : !rows.length || waiting ? (
          <SolidCard title={t.L('Checking all provinces…', 'កំពុងពិនិត្យខេត្តទាំងអស់…')}>
            <LoadingLines lines={6} height={56} label={t.L('Loading…', 'កំពុងបើក…')} />
          </SolidCard>
        ) : (
          <>
            <ProvincesSummary rows={rows} onRetry={() => { forecasts.retry(); readings.retry(); }} />
            <ProvinceList rows={rows} />
          </>
        )}
      </div>
    </>
  );
}
