'use client';
import type { ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingBlock, SourceTag } from '@/components/ui/States';
import { IconAir, IconCloud, IconDrop, IconSun, IconThermo, IconWind } from '@/components/ui/Icons';
import type { Reading } from '@/types/api';
import type { Resource } from '@/hooks/useResource';

/** Current conditions for the selected commune's province (DataEF snapshot). */
export function NowCard({ reading, provinceName, readings }: { reading: Reading | undefined; provinceName: string; readings: Resource<unknown> }) {
  const { t } = useLanguage();
  return (
    <Card
      id="now"
      icon={<IconThermo size={19} />}
      title={t.L('Right now', 'ពេលនេះ')}
      subtitle={t.L(`Provincial reading for ${provinceName}`, `លេខវាស់តាមខេត្ត ${provinceName}`)}
      action={<SourceTag kind="snapshot" />}
      delay={0.06}
    >
      {readings.error && !reading ? (
        <ErrorState error={readings.error} onRetry={readings.retry} />
      ) : !reading ? (
        <LoadingBlock lines={4} />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-2.5">
            <Metric icon={<IconThermo size={18} />} label={t.L('Temperature', 'សីតុណ្ហភាព')} value={`${t.num(reading.tempC, 1)}°C`} />
            <Metric icon={<IconSun size={18} />} label={t.L('Heat index', 'កម្ដៅដែលមានអារម្មណ៍')} value={`${t.num(reading.heatIndexC, 1)}°C`} />
            <Metric icon={<IconDrop size={18} />} label={t.L('Rain · humidity', 'ភ្លៀង · សំណើម')} value={`${t.num(reading.rainMm, 1)} ${t.unit.mm} · ${t.num(reading.humidity)}%`} />
            <Metric icon={<IconWind size={18} />} label={t.L('Wind · gust', 'ខ្យល់ · កន្ត្រាក់')} value={`${t.num(reading.windKmh, 1)} · ${t.num(reading.gustKmh, 1)} ${t.unit.kmh}`} hint={reading.windDir} />
            <Metric icon={<IconAir size={18} />} label="PM2.5" value={reading.pm25 == null ? '–' : `${t.num(reading.pm25, 1)} µg/m³`} />
            <Metric icon={<IconCloud size={18} />} label={t.L('UV · cloud', 'UV · ពពក')} value={`${t.num(reading.uv)} · ${t.num(reading.cloud)}%`} />
          </dl>
          <p className="mt-3 text-xs text-muted">
            {t.L(`Updated ${t.dateTime(reading.updated)}. One reading covers the whole province.`, `ធ្វើបច្ចុប្បន្នភាព ${t.dateTime(reading.updated)}។ លេខវាស់មួយគ្របដណ្ដប់ខេត្តទាំងមូល។`)}
          </p>
        </>
      )}
    </Card>
  );
}

function Metric({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-paper p-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        <span className="text-blue-600">{icon}</span>
        {label}
      </dt>
      <dd className="mt-1 text-[17px] font-semibold text-navy-900">
        {value}
        {hint && <span className="ml-1 text-xs font-normal text-muted">{hint}</span>}
      </dd>
    </div>
  );
}
