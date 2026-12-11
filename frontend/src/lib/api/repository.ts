import { getJson } from './client';
import type {
  Commune, CommuneDetail, DataCheckItem, DataSourceLink, District, Envelope, ForecastDay, MapCommune, Province, ProvinceMap, Reading, Scenario,
} from '@/types/api';

/** Everything the UI needs from the backend. Components and hooks depend on this interface only,
 *  so the HTTP implementation can be swapped (mock, server components, another API) without touching UI code. */
export interface WeatherRepository {
  provinces(): Promise<Envelope<Province[]>>;
  districts(provinceCode: string): Promise<Envelope<District[]>>;
  communes(filter: { district?: string; province?: string }): Promise<Envelope<Commune[]>>;
  searchCommunes(q: string, limit?: number): Promise<Envelope<CommuneDetail[]>>;
  commune(code: string): Promise<Envelope<CommuneDetail>>;
  provinceMap(): Promise<Envelope<ProvinceMap>>;
  communeMap(provinceCode: string): Promise<Envelope<MapCommune[]>>;
  readings(): Promise<Envelope<Record<string, Reading>>>;
  forecast(communeCode: string, scenario: Scenario): Promise<Envelope<ForecastDay[]>>;
  sources(): Promise<Envelope<DataSourceLink[]>>;
  dataCheck(): Promise<Envelope<DataCheckItem[]>>;
}

/** HTTP implementation for the NestJS API. Reference data is cached for the session; failed requests are not cached. */
export function createHttpRepository(get: typeof getJson = getJson): WeatherRepository {
  const cache = new Map<string, Promise<unknown>>();
  const cached = <T>(path: string): Promise<T> => {
    const hit = cache.get(path);
    if (hit) return hit as Promise<T>;
    const p = get<T>(path).catch((e) => {
      cache.delete(path);
      throw e;
    });
    cache.set(path, p);
    return p;
  };
  const qs = (o: Record<string, string | number | undefined>) =>
    new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();

  return {
    provinces: () => cached('/provinces'),
    districts: (province) => cached(`/districts?${qs({ province })}`),
    communes: (filter) => cached(`/communes?${qs(filter)}`),
    searchCommunes: (q, limit = 7) => get(`/communes/search?${qs({ q, limit })}`),
    commune: (code) => cached(`/communes/${encodeURIComponent(code)}`),
    provinceMap: () => cached('/map/provinces'),
    communeMap: (province) => cached(`/map/provinces/${encodeURIComponent(province)}/communes`),
    readings: () => cached('/readings/now'),
    forecast: (code, scenario) => cached(`/forecast/${encodeURIComponent(code)}?${qs({ scenario })}`),
    sources: () => cached('/sources'),
    dataCheck: () => cached('/data-check'),
  };
}

export const repository: WeatherRepository = createHttpRepository();
