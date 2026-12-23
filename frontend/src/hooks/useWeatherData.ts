'use client';
import { useEffect, useState } from 'react';
import { getJson } from '@/lib/api/client';
import { repository } from '@/lib/api/repository';
import type { Scenario } from '@/types/api';
import { useResource } from './useResource';

export interface VillageItem {
  code: string;
  communeCode: string;
  nameKh: string;
  nameEn: string;
  lat: number | null;
  lng: number | null;
}

// One hook per backend resource. UI code never calls fetch directly.

export const useProvinces = () => useResource('provinces', () => repository.provinces());
export const useReadings = () => useResource('readings', () => repository.readings());
export const useProvinceMap = () => useResource('map', () => repository.provinceMap());
export const useSources = () => useResource('sources', () => repository.sources());
export const useDataCheck = () => useResource('data-check', () => repository.dataCheck());

export const useCommune = (code: string | null) => useResource(code ? `commune:${code}` : null, () => repository.commune(code!));
export const useForecast = (code: string | null, scenario: Scenario) =>
  useResource(code ? `forecast:${code}:${scenario}` : null, () => repository.forecast(code!, scenario));
export const useDistricts = (province: string | null) =>
  useResource(province ? `districts:${province}` : null, () => repository.districts(province!));
export const useCommunesOf = (district: string | null) =>
  useResource(district ? `communes:${district}` : null, () => repository.communes({ district: district! }));
export const useVillagesOf = (communeCode: string | null) =>
  useResource(communeCode ? `villages:${communeCode}` : null, () =>
    getJson<VillageItem[]>(`/locations/communes/${encodeURIComponent(communeCode!)}/villages`),
  );
export const useCommuneMap = (province: string | null) =>
  useResource(province ? `commune-map:${province}` : null, () => repository.communeMap(province!));

export const useProvinceForecasts = (scenario: Scenario) =>
  useResource(`forecasts:provinces:${scenario}`, () => repository.provinceForecasts(scenario));
export const useCommuneForecasts = (province: string | null, scenario: Scenario) =>
  useResource(province ? `forecasts:communes:${province}:${scenario}` : null, () => repository.communeForecasts(province!, scenario));

/** Commune search, debounced by 200 ms. */
export function useCommuneSearch(query: string) {
  const [q, setQ] = useState(query.trim());
  useEffect(() => {
    const id = setTimeout(() => setQ(query.trim()), 200);
    return () => clearTimeout(id);
  }, [query]);
  return { ...useResource(q ? `search:${q}` : null, () => repository.searchCommunes(q, 7)), query: q };
}
