'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/client';

/** Connection errors are retried quietly (e.g. the API is still starting) before an error is shown. */
const AUTO_RETRIES = 4;
const RETRY_DELAY_MS = 1500;

export interface Resource<T> {
  data: T | undefined;
  error: Error | null;
  loading: boolean;
  /** True when `data` belongs to the current key (not left over from the previous commune). */
  fresh: boolean;
  retry: () => void;
}

/** Loads data for a key. Keeps the previous data while the next key loads, so the UI does not flash.
 *  Pass `null` as key to skip loading. */
export function useResource<T>(key: string | null, load: () => Promise<T>): Resource<T> {
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<{ data: T | undefined; dataKey: string | null; error: Error | null; loading: boolean }>({
    data: undefined,
    dataKey: null,
    error: null,
    loading: key !== null,
  });

  useEffect(() => {
    if (key === null) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setState((s) => ({ ...s, loading: true, error: null }));
    const attempt = (n: number) => {
      loadRef.current().then(
        (data) => alive && setState({ data, dataKey: key, error: null, loading: false }),
        (error: unknown) => {
          if (!alive) return;
          if (error instanceof ApiError && error.kind === 'network' && n < AUTO_RETRIES) {
            timer = setTimeout(() => attempt(n + 1), RETRY_DELAY_MS);
            return;
          }
          setState((s) => ({ ...s, data:undefined, dataKey:null, error: error instanceof Error ? error : new Error(String(error)), loading: false }));
        },
      );
    };
    attempt(0);
    const timed = /^(readings|forecast:|forecasts:|data-check)/.test(key);
    const refresh = () => {
      if (document.visibilityState === 'visible') setNonce(n => n+1);
    };
    const interval = timed ? setInterval(refresh, 5*60*1000) : undefined;
    if (timed) document.addEventListener('visibilitychange',refresh);
    return () => {
      alive = false;
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange',refresh);
    };
  }, [key, nonce]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);
  const { data, dataKey, error, loading } = state;
  return { data, error, loading, fresh: data !== undefined && dataKey === key, retry };
}
