const defaultApiUrl =
  process.env.NODE_ENV === 'development'
    ? '/api/v1'
    : 'https://backend-weather.seang.shop/api/v1';

/** Runtime settings. NEXT_PUBLIC_* values are inlined at build time. */
export const env = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? defaultApiUrl).replace(/\/$/, ''),
  requestTimeoutMs: 15000,
  defaultCommune: '171002', // Svay Dankum, Siem Reap
} as const;
