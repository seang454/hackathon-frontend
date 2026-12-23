import { springRepository } from './spring';
import type {
  Commune, CommuneDetail, DataCheckItem, DataSourceLink, District, Envelope, ForecastDay, MapCommune, Province, ProvinceForecast, ProvinceMap, Reading, Scenario,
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
  /** Province forecast points and cached communes in one province (Map and Provinces pages). */
  provinceForecasts(scenario: Scenario): Promise<Envelope<Record<string, ProvinceForecast>>>;
  communeForecasts(provinceCode: string, scenario: Scenario): Promise<Envelope<Record<string, ForecastDay[]>>>;
  sources(): Promise<Envelope<DataSourceLink[]>>;
  dataCheck(): Promise<Envelope<DataCheckItem[]>>;
}

export const repository: WeatherRepository = springRepository();
