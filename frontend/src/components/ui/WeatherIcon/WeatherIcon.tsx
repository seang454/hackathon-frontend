import type { DayIcon } from '@/lib/domain/condition';

const CLOUD = 'M9.5 25.5h14.2a5.3 5.3 0 00.7-10.55A7.6 7.6 0 009.9 13.7 5.95 5.95 0 009.5 25.5z';

/** Forecast icons: one line weight, amber only for sun, blue only for water. Always shown beside words. */
export function WeatherIcon({ icon, size = 32 }: { icon: DayIcon; size?: number }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const sun = { ...line, stroke: 'var(--c-sun)' };
  const water = { ...line, stroke: 'var(--c-water)', strokeWidth: 2.2 };
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      {(icon === 'sun' || icon === 'hot') && (
        <>
          <circle cx="17" cy="17" r="6" {...sun} fill="var(--c-sun)" fillOpacity={icon === 'hot' ? 1 : 0.22} />
          <path d="M17 4v3M17 27v3M4 17h3M27 17h3M7.8 7.8l2.1 2.1M24.1 24.1l2.1 2.1M7.8 26.2l2.1-2.1M24.1 9.9l2.1-2.1" {...sun} />
        </>
      )}
      {(icon === 'cloud' || icon === 'showers') && <path d="M22.5 9.8a5.4 5.4 0 013.6 7M24 4.5v1.8M30.4 9.1l-1.6 1M17.7 6.3l1.1 1.4" {...sun} />}
      {icon !== 'sun' && icon !== 'hot' && <path d={CLOUD} transform={icon === 'cloud' ? 'translate(-1 1)' : 'translate(-.5 -3)'} {...line} />}
      {icon === 'showers' && <path d="M12 26.5l-1 2.5M19 26.5l-1 2.5" {...water} />}
      {icon === 'rain' && <path d="M10.5 26.5l-1.7 4M16.5 26.5l-1.7 4M22.5 26.5l-1.7 4" {...water} />}
      {icon === 'storm' && (
        <>
          <path d="M9.5 26.5l-1.7 4M24.5 26.5l-1.7 4" {...water} />
          <path d="M17.5 24.5l-3.2 4.3h3.6l-1.8 3.7" {...line} />
        </>
      )}
    </svg>
  );
}
