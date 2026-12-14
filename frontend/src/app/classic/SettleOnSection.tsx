'use client';
import { useEffect } from 'react';

/** Version 1 grows while its data loads, which pushes the linked section away.
 *  Keeps the section in place for a few seconds, and stops as soon as the user scrolls. */
export function SettleOnSection() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const stop = new AbortController();
    const settle = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    const ro = new ResizeObserver(settle);
    ro.observe(document.body);
    const end = () => {
      ro.disconnect();
      stop.abort();
    };
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, end, { signal: stop.signal, passive: true });
    const timer = setTimeout(end, 4000);
    return () => {
      clearTimeout(timer);
      end();
    };
  }, []);
  return null;
}
