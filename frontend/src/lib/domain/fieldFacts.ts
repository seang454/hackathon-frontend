/** Raw `/weather/forecast` answer, reduced to what the field panel reads. */
export interface RawForecast {
  stale: boolean;
  forecast: {
    hourly?: { time?: string[]; precipitation?: (number | null)[]; soil_moisture_3_to_9cm?: (number | null)[] };
    daily?: { time?: string[]; et0_fao_evapotranspiration?: (number | null)[] };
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
