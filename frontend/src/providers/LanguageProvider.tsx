'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { makeT, type T } from '@/lib/i18n/translate';
import type { Lang } from '@/types/domain';

interface LanguageContext {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: T;
}

const Ctx = createContext<LanguageContext | null>(null);
const STORAGE_KEY = 'wfc-lang';

/** Khmer is the default; the choice is remembered on this device. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('kh');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'kh') setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === 'kh' ? 'km' : 'en';
  }, [lang]);

  const value = useMemo<LanguageContext>(
    () => ({
      lang,
      t: makeT(lang),
      setLang: (l) => {
        setLangState(l);
        localStorage.setItem(STORAGE_KEY, l);
      },
    }),
    [lang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLanguage() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
