import { env } from '@/config/env';

export type ApiErrorKind = 'network' | 'timeout' | 'http';

export class ApiError extends Error {
  constructor(message: string, readonly kind: ApiErrorKind, readonly status: number | null = null) {
    super(message);
    this.name = 'ApiError';
  }
}

/** GET a JSON resource from the backend, with a timeout and typed errors. */
export async function getJson<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(env.requestTimeoutMs),
    });
  } catch (e) {
    if (e instanceof DOMException && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
      throw new ApiError('The data service took too long to answer.', 'timeout');
    }
    throw new ApiError('Cannot reach the data service.', 'network');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string | string[] };
      if (body.message) message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(message, 'http', res.status);
  }
  return (await res.json()) as T;
}
