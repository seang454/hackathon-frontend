/** Raw `/weather/forecast` answer, reduced to what the field panel reads. */
export interface RawForecast {
  stale: boolean;
  forecast: {
    hourly?: { time?: string[]; precipitation?: (number | null)[]; soil_moisture_3_to_9cm?: (number | null)[] };
    daily?: {
      time?: string[];
      et0_fao_evapotranspiration?: (number | null)[];
      precipitation_sum?: (number | null)[];
      precipitation_probability_max?: (number | null)[];
      temperature_2m_max?: (number | null)[];
      wind_gusts_10m_max?: (number | null)[];
    };
  } | null;
}

export interface FieldFacts {
  et0Mm: number | null;
  rain24hMm: number | null;
  soilMoisture: number | null;
}

const real = (n: number | null | undefined): number | null => (typeof n === 'number' && Number.isFinite(n) ? n : null);

/** Weather at a field without any crop judgement. A missing or misdated value stays null. */
export function fieldFacts(raw: RawForecast, now: number): FieldFacts {
  const hourly = raw.stale ? undefined : raw.forecast?.hourly;
  const daily = raw.stale ? undefined : raw.forecast?.daily;
  const cambodia = new Date(now + 7 * 3_600_000).toISOString();
  const hour = hourly?.time?.indexOf(`${cambodia.slice(0, 13)}:00`) ?? -1;
  const day = daily?.time?.indexOf(cambodia.slice(0, 10)) ?? -1;
  const rain = hour < 0 ? [] : (hourly?.precipitation ?? []).slice(hour, hour + 24).map(real);
  return {
    et0Mm: day < 0 ? null : real(daily?.et0_fao_evapotranspiration?.[day]),
    rain24hMm: rain.length === 24 && rain.every((mm) => mm !== null) ? rain.reduce((sum, mm) => sum + mm, 0) : null,
    soilMoisture: hour < 0 ? null : real(hourly?.soil_moisture_3_to_9cm?.[hour]),
  };
}

export interface DayFacts {
  date: string;
  rainMm: number | null;
  rainChancePct: number | null;
  maxTempC: number | null;
  gustKmh: number | null;
}

export interface WeekFacts {
  /** From today in Cambodia, at most 7. */
  days: DayFacts[];
  /** Totals and the hottest day are null when any day is missing: a partial sum would look too low. */
  rainMm: number | null;
  et0Mm: number | null;
  hottest: { date: string; maxTempC: number } | null;
  windiest: { date: string; gustKmh: number } | null;
}

/** The days ahead, or null when there is no fresh forecast that holds today. */
export function weekFacts(raw: RawForecast, now: number): WeekFacts | null {
  const daily = raw.stale ? undefined : raw.forecast?.daily;
  const today = daily?.time?.indexOf(new Date(now + 7 * 3_600_000).toISOString().slice(0, 10)) ?? -1;
  if (!daily?.time || today < 0) return null;
  const dates = daily.time.slice(today, today + 7);
  const values = (list: (number | null)[] | undefined) => dates.map((_, i) => real(list?.[today + i]));
  const total = (list: (number | null)[]) => (list.every((n) => n !== null) ? list.reduce((sum, n) => sum + n, 0) : null);
  const rain = values(daily.precipitation_sum);
  const chance = values(daily.precipitation_probability_max);
  const hot = values(daily.temperature_2m_max);
  const gust = values(daily.wind_gusts_10m_max);
  const top = hot.every((n) => n !== null) ? Math.max(...hot) : null;
  const strongest = gust.every((n) => n !== null) ? Math.max(...gust) : null;
  return {
    days: dates.map((date, i) => ({ date, rainMm: rain[i], rainChancePct: chance[i], maxTempC: hot[i], gustKmh: gust[i] })),
    rainMm: total(rain),
    et0Mm: total(values(daily.et0_fao_evapotranspiration)),
    hottest: top === null ? null : { date: dates[hot.indexOf(top)], maxTempC: top },
    windiest: strongest === null ? null : { date: dates[gust.indexOf(strongest)], gustKmh: strongest },
  };
}
