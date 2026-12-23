'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { env } from '@/config/env';
import { detectCurrentCommune, detectCurrentPosition } from '@/lib/domain/currentCommune';
import type { Scenario } from '@/types/api';
import type { Audience } from '@/types/domain';

export type Session = { token: string; fullName: string; userId: number; role?: string };

function extractRoleFromJwt(token: string): string | undefined {
  try {
    const part = token.split('.')[1];
    if (!part) return undefined;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { role?: string };
    return typeof payload.role === 'string' ? payload.role : undefined;
  } catch {
    return undefined;
  }
}

function normalizeSession(s: Session | null): Session | null {
  if (!s) return null;
  return s.role ? s : { ...s, role: extractRoleFromJwt(s.token) };
}
export interface UserGeoPosition {
  lat: number;
  lng: number;
  accuracy: number;
}
interface AppState {
  session: Session|null;
  setSession: (s:Session|null)=>void;
  /** False until the saved commune has been read, so the wrong place never flashes. */
  ready: boolean;
  communeCode: string;
  setCommuneCode: (code: string) => void;
  userPos: UserGeoPosition | null;
  locating: boolean;
  locateError: 'denied' | 'unsupported' | 'failed' | null;
  clearLocateError: () => void;
  detectLocation: () => Promise<string | null>;
  showLocationPrompt: boolean;
  allowLocation: () => void;
  dismissLocationPrompt: () => void;
  scenario: Scenario;
  setScenario: (s: Scenario) => void;
  audience: Audience;
  setAudience: (a: Audience) => void;
}

const Ctx = createContext<AppState | null>(null);
const SESSION_KEY = 'wfc-session';
const COMMUNE_KEY = 'wfc-commune';
const AUDIENCE_KEY = 'wfc-audience';
const AUDIENCES: Audience[] = ['farmer', 'fisher', 'family', 'school'];

/** What the user chose, shared by every page. A drill is never saved: reloading always ends it. */
export function AppStateProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [communeCode, setCommune] = useState<string>(env.defaultCommune);
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [audience, setAudienceState] = useState<Audience>('farmer');
  const [userPos, setUserPos] = useState<UserGeoPosition | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<'denied' | 'unsupported' | 'failed' | null>(null);
  const manualChoice = useRef(false);
  const locationLookup = useRef<Promise<string | null> | null>(null);
  const [locationStep, setLocationStep] = useState<'idle' | 'prompt' | 'locating' | 'done'>('idle');

  const detectLocation = useCallback(async (): Promise<string | null> => {
    setLocating(true);
    setLocateError(null);
    try {
      const loc = await detectCurrentPosition();
      manualChoice.current = true;
      setLocationStep('done');
      setUserPos({ lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy });
      setCommune(loc.communeCode);
      localStorage.setItem(COMMUNE_KEY, loc.communeCode);
      return loc.communeCode;
    } catch (err) {
      const msg = (err as Error)?.message;
      const geoCode = (err as GeolocationPositionError)?.code;
      if (geoCode === 1) setLocateError('denied');
      else if (msg === 'UNSUPPORTED') setLocateError('unsupported');
      else setLocateError('failed');
      return null;
    } finally {
      setLocating(false);
    }
  }, []);

  const allowLocation = useCallback(() => {
    if (manualChoice.current || locationLookup.current) return;
    // Start the browser's permission request directly from the Allow button.
    locationLookup.current = detectCurrentCommune();
    setLocationStep('locating');
  }, []);

  useEffect(() => {
    try {
      const rawSession = localStorage.getItem(SESSION_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as Session;
        if (parsed?.token && typeof parsed.userId === 'number') setSession(normalizeSession(parsed));
      }
    } catch {
      /* ignore corrupted session */
    }
    const code = localStorage.getItem(COMMUNE_KEY);
    if (code && /^\d{6}$/.test(code)) setCommune(code);
    const who = localStorage.getItem(AUDIENCE_KEY) as Audience | null;
    if (who && AUDIENCES.includes(who)) setAudienceState(who);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || pathname !== '/' || locationStep !== 'idle' || manualChoice.current) return;
    let active = true;
    async function checkPermission() {
      if (!navigator.geolocation) {
        setLocationStep('done');
        return;
      }
      let permission: PermissionState = 'prompt';
      try {
        permission = (await navigator.permissions?.query({ name: 'geolocation' }))?.state ?? 'prompt';
      } catch {
        // Browsers that cannot check permission can still request it after the user opts in.
      }
      if (!active || manualChoice.current) return;
      if (permission === 'granted') allowLocation();
      else setLocationStep(permission === 'denied' ? 'done' : 'prompt');
    }
    void checkPermission();
    return () => { active = false; };
  }, [ready, pathname, locationStep, allowLocation]);

  useEffect(() => {
    const lookup = locationLookup.current;
    if (pathname !== '/' || locationStep !== 'locating' || !lookup) return;
    let active = true;
    void lookup.then((code) => {
      if (!active || manualChoice.current) return;
      setLocationStep('done');
      if (code) setCommune(code);
    });
    return () => { active = false; };
  }, [pathname, locationStep]);

  const value = useMemo<AppState>(
    () => ({
      session,
      setSession: (s) => {
        const normalized = normalizeSession(s);
        setSession(normalized);
        if (normalized) localStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
        else localStorage.removeItem(SESSION_KEY);
      },
      ready,
      communeCode,
      setCommuneCode: (code) => {
        manualChoice.current = true;
        setLocationStep('done');
        setCommune(code);
        localStorage.setItem(COMMUNE_KEY, code);
      },
      userPos,
      locating,
      locateError,
      clearLocateError: () => setLocateError(null),
      detectLocation,
      showLocationPrompt: pathname === '/' && locationStep === 'prompt',
      allowLocation,
      dismissLocationPrompt: () => setLocationStep('done'),
      scenario,
      setScenario,
      audience,
      setAudience: (a) => {
        setAudienceState(a);
        localStorage.setItem(AUDIENCE_KEY, a);
      },
    }),
    [session, ready, communeCode, userPos, locating, locateError, detectLocation, scenario, audience, pathname, locationStep, allowLocation],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
