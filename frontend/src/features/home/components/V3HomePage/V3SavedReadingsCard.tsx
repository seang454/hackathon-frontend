'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { ageText } from '@/lib/domain/age';
import { LoadingLines, MissingNote } from '@/components/ui/SolidCard';
import type { WeatherState } from '@/providers/WeatherProvider';

/** V3 Last saved readings card with soft rounded 2-column metric tiles. */
export function V3SavedReadingsCard({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { reading: r, readingsLoading, readings, commune, now } = home;
  const province = commune ? t.pick(commune.province) : '';
  const missing = t.L('Missing', 'គ្មានទិន្នន័យ');
  const val = (v: number | null | undefined, unit: string, dec = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? `${t.num(v, dec)}${unit}` : missing;

  return (
    <section
      aria-label={t.L('Live readings', 'លេខវាស់ផ្ទាល់')}
      className="glass-card rounded-[28px] p-5 text-fg"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold leading-normal">
          {t.L('Live readings', 'លេខវាស់ផ្ទាល់')}
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-well px-2.5 py-1 text-[12px] font-medium text-fg2">
          <span aria-hidden="true" className={`size-2 rounded-full ${home.liveConnected ? 'bg-emerald-500 motion-safe:animate-pulse' : 'bg-sky-500'}`} />
          {t.L('Live · DataEF', 'ផ្ទាល់ · DataEF')}
        </span>
      </div>

      {r ? (
        <>
          <div className="mt-2.5 text-[15px] leading-relaxed">
            <strong className="block font-semibold">{now === null ? ' ' : ageText(r.updated, now, t)}</strong>
            <span className="text-[14px] text-fg2">
              {t.L(`Updated ${t.dateTime(r.updated)} · Real-time DataEF.`, `ធ្វើបច្ចុប្បន្នភាព ${t.dateTime(r.updated)} · DataEF ផ្ទាល់។`)}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2">
            <Tile label={t.L('Temperature', 'សីតុណ្ហភាព')} value={val(r.tempC, '°C', 1)} />
            <Tile label={t.L('Heat index', 'សន្ទស្សន៍កម្ដៅ')} value={val(r.heatIndexC, '°C', 1)} />
            <Tile label={t.L('Rain', 'ភ្លៀង')} value={val(r.rainMm, ` ${t.unit.mm}`, 1)} />
            <Tile label={t.L('Humidity', 'សំណើម')} value={val(r.humidity, '%')} />
            <Tile label={t.L('Gusts', 'ខ្យល់កន្ត្រាក់')} value={val(r.gustKmh, ` ${t.unit.kmh}`)} />
            <Tile label={t.L('Wind', 'ខ្យល់')} value={val(r.windKmh, ` ${t.unit.kmh}`)} />
            <Tile label={t.L('Fine dust PM2.5', 'ធូលីល្អិត PM2.5')} value={val(r.pm25, ' µg/m³', 1)} />
            <Tile label="UV" value={val(r.uv, '')} />
          </dl>

          <p className="mt-3 text-[13px] leading-relaxed text-fg2">
            {t.L(`From DataEF. One reading covers all of ${province}.`, `ប្រភព DataEF។ លេខវាស់មួយសម្រាប់ខេត្ត${province}ទាំងមូល។`)}
          </p>
        </>
      ) : readingsLoading ? (
        <div className="mt-3">
          <LoadingLines label={t.L('Loading the last readings…', 'កំពុងបើកលេខវាស់ចុងក្រោយ…')} />
        </div>
      ) : (
        <div className="mt-3">
          <MissingNote
            text={t.L('The last readings for this province are missing.', 'គ្មានលេខវាស់ចុងក្រោយសម្រាប់ខេត្តនេះទេ។')}
            action={t.L('Try again', 'សាកម្ដងទៀត')}
            onRetry={readings.retry}
          />
        </div>
      )}
    </section>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] bg-well px-3.5 py-3">
      <dt className="truncate text-[13px] text-fg2">{label}</dt>
      <dd className="mt-0.5 truncate text-[15px] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
