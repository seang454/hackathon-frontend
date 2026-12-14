'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MOTION_KEY, PERF_KEY, THEME_KEY } from './displayBoot';

export type ThemeChoice = 'auto' | 'light' | 'dark';

interface DisplayContext {
  theme: ThemeChoice;
  setTheme: (t: ThemeChoice) => void;
  skyMotion: boolean;
  setSkyMotion: (on: boolean) => void;
}

const Ctx = createContext<DisplayContext | null>(null);

/** Theme and sky-motion choices. Components never read the computer's colour scheme directly:
 *  it only matters here, when the choice is "auto". Everything else follows <html data-theme>. */
export function DisplayProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>('auto');
  const [skyMotion, setSkyMotionState] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') setThemeState(saved);
    setSkyMotionState(localStorage.getItem(MOTION_KEY) !== 'off');
  }, []);

  useEffect(() => {
    if (theme !== 'auto') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const follow = () => {
      if (!localStorage.getItem(THEME_KEY)) document.documentElement.dataset.theme = mq.matches ? 'dark' : 'light';
    };
    mq.addEventListener('change', follow);
    return () => mq.removeEventListener('change', follow);
  }, [theme]);

  // If the first seconds are not smooth, switch to the light version of the effects for this visit.
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.perf === 'low' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let slow = 0;
    let frames = 0;
    let last = 0;
    const step = (now: number) => {
      if (last && document.visibilityState === 'visible') {
        frames++;
        if (now - last > 28) slow++;
      }
      last = now;
      if (frames < 90) raf = requestAnimationFrame(step);
      else if (slow > 30) {
        root.dataset.perf = 'low';
        sessionStorage.setItem(PERF_KEY, 'low');
      }
    };
    const id = setTimeout(() => (raf = requestAnimationFrame(step)), 1500);
    return () => {
      clearTimeout(id);
      cancelAnimationFrame(raf);
    };
  }, []);

  const setTheme = useCallback((t: ThemeChoice) => {
    setThemeState(t);
    if (t === 'auto') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, t);
    const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, []);

  const setSkyMotion = useCallback((on: boolean) => {
    setSkyMotionState(on);
    localStorage.setItem(MOTION_KEY, on ? 'on' : 'off');
    document.documentElement.dataset.sky = on ? 'on' : 'off';
  }, []);

  const value = useMemo(() => ({ theme, setTheme, skyMotion, setSkyMotion }), [theme, setTheme, skyMotion, setSkyMotion]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDisplay() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDisplay must be used inside DisplayProvider');
  return ctx;
}
