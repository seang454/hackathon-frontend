'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { env } from '@/config/env';
import { detectCurrentCommune } from '@/lib/domain/currentCommune';
import type { Scenario } from '@/types/api';
import type { Audience } from '@/types/domain';

interface AppState {
  /** False until the saved commune has been read, so the wrong place never flashes. */
  ready: boolean;
  communeCode: string;
  setCommuneCode: (code: string) => void;
  scenario: Scenario;
  setScenario: (s: Scenario) => void;
  audience: Audience;
  setAudience: (a: Audience) => void;
}

const Ctx = createContext<AppState | null>(null);
const COMMUNE_KEY = 'wfc-commune';
const AUDIENCE_KEY = 'wfc-audience';
const AUDIENCES: Audience[] = ['farmer', 'fisher', 'family', 'school'];

/** What the user chose, shared by every page. A drill is never saved: reloading always ends it. */
export function AppStateProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [communeCode, setCommune] = useState<string>(env.defaultCommune);
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [audience, setAudienceState] = useState<Audience>('farmer');
  const manualChoice = useRef(false);
  const locationLookup = useRef<Promise<string | null> | null>(null);
  const locationHandled = useRef(false);

  useEffect(() => {
    const code = localStorage.getItem(COMMUNE_KEY);
    if (code && /^\d{6}$/.test(code)) setCommune(code);
    const who = localStorage.getItem(AUDIENCE_KEY) as Audience | null;
    if (who && AUDIENCES.includes(who)) setAudienceState(who);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || pathname !== '/' || manualChoice.current || locationHandled.current) return;
    const lookup = locationLookup.current ??= detectCurrentCommune();
    let active = true;
    void lookup.then((code) => {
      if (!active || manualChoice.current) return;
      locationHandled.current = true;
      if (code) setCommune(code);
    });
    return () => { active = false; };
  }, [ready, pathname]);

  const value = useMemo<AppState>(
    () => ({
      ready,
      communeCode,
      setCommuneCode: (code) => {
        manualChoice.current = true;
        setCommune(code);
        localStorage.setItem(COMMUNE_KEY, code);
      },
      scenario,
      setScenario,
      audience,
      setAudience: (a) => {
        setAudienceState(a);
        localStorage.setItem(AUDIENCE_KEY, a);
      },
    }),
    [ready, communeCode, scenario, audience],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
