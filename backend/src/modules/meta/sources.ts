import type { DataSourceLink } from '../../contracts/api.types';

export const SOURCES: DataSourceLink[] = [
  { label: 'DataEF · Weather Forecast Cambodia (real-time API)', url: 'https://data.mef.gov.kh/datasets/pd_66a0cd503e0bd300012638fb5' },
  { label: 'DataEF · Air Quality Index Cambodia', url: 'https://data.mef.gov.kh/datasets/pd_674588f363ddef0001b3c509' },
  { label: 'DataEF · Ultraviolet Index Cambodia', url: 'https://data.mef.gov.kh/datasets/pd_6745895a63ddef0001b3c50a' },
  { label: 'DataEF · Province, District and Commune Lists 2025 (MLMUPC)', url: 'https://data.mef.gov.kh/datasets/pd_66a8603900604c000123e146' },
  { label: 'DataEF · Commune and Province Boundaries (OCHA)', url: 'https://data.mef.gov.kh/datasets/pd_66c2f89949eb6c00013c1385' },
  { label: 'DataEF · Population by Province 2024 (NIS)', url: 'https://data.mef.gov.kh/datasets/pd_6850e9421b4d5f000166ac2f' },
  { label: 'Forecast · Open-Meteo.com', url: 'https://open-meteo.com/', licence: 'CC BY 4.0' },
];
