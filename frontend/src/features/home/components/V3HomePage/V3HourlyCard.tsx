'use client';
import { useState } from 'react';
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

  const [selection, setSelection] = useState('');
  const key = (hour: HourlyPoint) => [home.communeCode, home.scenario, today?.date, hour.time].join(':');
  const active = hours.find(h => key(h) === selection) ?? hours[0];

  if (!forecastLoading && !hours.length) return null;

  return (
    <section
      aria-label={t.L('Today by the hour', 'អាកាសធាតុតាមម៉ោងថ្ងៃនេះ')}
      className="glass-card rounded-3xl p-5 text-fg"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-medium leading-snug">{t.L('Upcoming hours', 'ម៉ោងបន្ទាប់')}</h2>
        <p className="text-[13px] text-fg2">
          {drill ? t.L('Drill numbers', 'លេខសមយុទ្ធ') : home.commune ? t.L(`Every 3 hours, forecast for ${home.commune.en}`, `រៀងរាល់ ៣ ម៉ោង ព្យាករណ៍សម្រាប់${home.commune.kh}`) : t.L('Every 3 hours', 'រៀងរាល់ ៣ ម៉ោង')}
        </p>
      </div>

      {hours.length ? (
        <>
          <ol className="grid grid-cols-5 gap-1.5">
            {hours.map((h) => {
              const selected = h === active;
              const tomorrow = h.time < hours[0].time;
              return (
                <li key={key(h)} className="min-w-0">
                  <button type="button" aria-pressed={selected} onClick={() => setSelection(key(h))}
                    className={`v2-press flex w-full flex-col items-center gap-2 rounded-2xl py-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-accent ${selected ? 'bg-accent/10 ring-1 ring-accent/25' : 'hover:bg-well'}`}>
                    <span className="text-[13px] font-medium tabular-nums">{t.digits(h.time)}{tomorrow && <sup>+</sup>}</span>
                    <span className={`grid size-9 place-items-center rounded-full ${selected ? 'bg-accent text-on-accent' : 'bg-well text-fg'}`}>
                      <WeatherIcon icon={hourlyIcon(h)} size={20} />
                    </span>
                    <span className="text-[15px] font-medium tabular-nums">{t.num(h.tempC)}°</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div aria-live="polite" aria-atomic="true" className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-hair pt-3 text-sm leading-relaxed">
            <strong>{active.time < hours[0].time ? t.L('Tomorrow', 'ថ្ងៃស្អែក') : t.L('Today', 'ថ្ងៃនេះ')} {t.digits(active.time)}</strong>
            <span className="text-fg2">{t.L('Rain chance in this hour', 'ឱកាសភ្លៀងក្នុងម៉ោងនេះ')} <b className="text-fg">{t.num(active.rainChance)}%</b></span>
            <span className="text-fg2">{t.L('Rain', 'ភ្លៀង')} <b className="text-fg">{t.num(active.rainMm, 1)} {t.unit.mm}</b></span>
          </div>
        </>
      ) : (
        <LoadingLines lines={1} height={74} label={t.L('Loading hourly forecast…', 'កំពុងបើកការព្យាករណ៍តាមម៉ោង…')} />
      )}
    </section>
  );
}
