'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { ageText } from '@/lib/domain/age';
import type { WeatherState } from '@/providers/WeatherProvider';
import { SolidCard, LoadingLines, MissingNote } from '@/components/ui/SolidCard';

/** The saved DataEF reading for the province. Its age comes first, because it is not live. */
export function SavedReadings({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { reading: r, readingsLoading, readings, commune, now } = home;
  const province = commune ? t.pick(commune.province) : '';
  const missing = t.L('Missing', 'គ្មានទិន្នន័យ');
  const val = (v: number | null | undefined, unit: string, dec = 0) => (typeof v === 'number' && Number.isFinite(v) ? `${t.num(v, dec)}${unit}` : missing);

  return (
    <SolidCard title={t.L('Live readings', 'លេខវាស់ផ្ទាល់')} note={t.L('Live · DataEF', 'ផ្ទាល់ · DataEF')}>
      {r ? (
        <>
          <p className="text-[15px] leading-relaxed">
            <strong className="font-semibold">{now === null ? ' ' : ageText(r.updated, now, t)}</strong>
            <span className="block text-[14px] text-fg2">{t.L(`Updated ${t.dateTime(r.updated)} · Real-time DataEF.`, `ធ្វើបច្ចុប្បន្នភាព ${t.dateTime(r.updated)} · DataEF ផ្ទាល់។`)}</span>
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-5">
            <Row label={t.L('Temperature', 'សីតុណ្ហភាព')} value={val(r.tempC, '°C', 1)} />
            <Row label={t.L('Heat index', 'សន្ទស្សន៍កម្ដៅ')} value={val(r.heatIndexC, '°C', 1)} />
            <Row label={t.L('Rain', 'ភ្លៀង')} value={val(r.rainMm, ` ${t.unit.mm}`, 1)} />
            <Row label={t.L('Humidity', 'សំណើម')} value={val(r.humidity, '%')} />
            <Row label={t.L('Gusts', 'ខ្យល់កន្ត្រាក់')} value={val(r.gustKmh, ` ${t.unit.kmh}`)} />
            <Row label={t.L('Wind', 'ខ្យល់')} value={val(r.windKmh, ` ${t.unit.kmh}`)} />
            <Row label={t.L('Fine dust PM2.5', 'ធូលីល្អិត PM2.5')} value={val(r.pm25, ' µg/m³', 1)} />
            <Row label="UV" value={val(r.uv, '')} />
          </dl>
          <p className="mt-3 text-[13px] leading-relaxed text-fg2">{t.L(`From DataEF. One reading covers all of ${province}.`, `ប្រភព DataEF។ លេខវាស់មួយសម្រាប់ខេត្ត${province}ទាំងមូល។`)}</p>
        </>
      ) : readingsLoading ? (
        <LoadingLines label={t.L('Loading the last readings…', 'កំពុងបើកលេខវាស់ចុងក្រោយ…')} />
      ) : (
        <MissingNote text={t.L('The last readings for this province are missing.', 'គ្មានលេខវាស់ចុងក្រោយសម្រាប់ខេត្តនេះទេ។')} action={t.L('Try again', 'សាកម្ដងទៀត')} onRetry={readings.retry} />
      )}
    </SolidCard>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-hair py-2">
      <dt className="text-[13px] leading-relaxed text-fg2">{label}</dt>
      <dd className="text-[16px] font-semibold leading-relaxed">{value}</dd>
    </div>
  );
}
