/** Runtime settings. NEXT_PUBLIC_* values are inlined at build time. */
export const env = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(/\/$/, ''),
  requestTimeoutMs: 6000,
  defaultCommune: '171002', // Svay Dankum, Siem Reap
} as const;
