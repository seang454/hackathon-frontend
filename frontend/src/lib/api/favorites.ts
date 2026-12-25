import { env } from '@/config/env';

/** A saved place. The crop is set only when it was saved from the crop page. */
export interface SavedField {
  id: number;
  locationCode: string;
  label: string;
  cropCode?: string | null;
}

export class SaveFieldError extends Error {
  constructor(readonly reason: 'limit' | 'login' | 'other') {
    super(reason);
    this.name = 'SaveFieldError';
  }
}

async function call<T>(token: string, body?: object): Promise<T> {
  const res = await fetch(`${env.apiUrl}/auth/favorites`, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(env.requestTimeoutMs),
  });
  if (res.ok) return (await res.json()) as T;
  const text = await res.text().catch(() => '');
  // A full list and an ended login both answer 403. Only the first one names the limit.
  if (/limit reached/i.test(text)) throw new SaveFieldError('limit');
  throw new SaveFieldError(res.status === 401 || res.status === 403 ? 'login' : 'other');
}

export const savedFields = (token: string) => call<SavedField[]>(token);
export const saveField = (token: string, field: { locationCode: string; label: string; cropCode?: string }) => call<SavedField>(token, field);
