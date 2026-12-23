'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { WeatherIcon } from '@/components/ui/WeatherIcon';
import { LoadingLines } from '@/components/ui/SolidCard';
import type { DayIcon } from '@/lib/domain/condition';
import type { HourlyPoint } from '@/types/api';
import type { WeatherState } from '@/providers/WeatherProvider';

function hourlyIcon(h: HourlyPoint): DayIcon {
  const code = h.weatherCode;
  if (code !== null && code >= 95) return 'storm';
  if (h.rainMm >= 4 || (code !== null && code >= 63 && code <= 82)) return 'rain';
  if (h.rainMm >= 0.4 || h.rainChance >= 45 || (code !== null && code >= 51 && code <= 61)) return 'showers';
  if (h.tempC >= 36) return 'hot';
  if (code !== null && code >= 2) return 'cloud';
  return 'sun';
}

/** Today by the hour (06:00, 09:00, 12:00, 15:00, 18:00) powered by Open-Meteo hourly data. */
export function V3HourlyCard({ home }: { home: WeatherState }) {
  const { t } = useLanguage();
  const { today, drill, forecastLoading } = home;
  const hours = today?.hourly ?? [];

  if (!forecastLoading && !hours.length) return null;

  return (
    <section
      aria-label={t.L('Today by the hour', 'អាកាសធាតុតាមម៉ោងថ្ងៃនេះ')}
      className="glass-card rounded-[28px] p-5 text-fg"
    >
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-[18px] font-semibold leading-normal">{t.L('Upcoming hours', 'ម៉ោងបន្ទាប់')}</h2>
        <p className="text-[13px] font-medium text-fg2">
          {drill ? t.L('Drill numbers', 'លេខសមយុទ្ធ') : t.L('Live', 'ផ្ទាល់')}
        </p>
      </div>

      {hours.length ? (
        <ol className="grid grid-cols-5 gap-1.5">
          {hours.map((h, idx) => (
            <li
              key={`${h.time}-${idx}`}
              className={`flex flex-col items-center gap-2 rounded-2xl py-2 text-center ${
                idx === 0 ? 'bg-accent/10 ring-1 ring-accent/25' : ''
              }`}
            >
              <span className={`text-[13px] tabular-nums ${idx === 0 ? 'font-semibold text-accent' : 'text-fg2'}`}>
                {idx === 0 ? t.L('Now', 'ឥឡូវ') : t.digits(h.time)}
              </span>
              <span className={`grid size-10 place-items-center rounded-full ${idx === 0 ? 'bg-accent text-on-accent' : 'bg-well text-fg'}`}>
                <WeatherIcon icon={hourlyIcon(h)} size={22} />
              </span>
              <span className="text-[15px] font-semibold tabular-nums">{t.num(h.tempC)}°</span>
            </li>
          ))}
        </ol>
      ) : (
        <LoadingLines lines={1} height={74} label={t.L('Loading hourly forecast…', 'កំពុងបើកការព្យាករណ៍តាមម៉ោង…')} />
      )}
    </section>
  );
}
