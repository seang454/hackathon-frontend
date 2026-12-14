'use client';
import { useEffect, useState } from 'react';

/** Current time, refreshed every minute. Null on the server, so server and browser never disagree. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
