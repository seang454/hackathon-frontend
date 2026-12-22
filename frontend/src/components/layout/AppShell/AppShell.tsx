'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { IconSearch, IconSliders, IconUser } from '@/components/ui/Icons';
import { APP_NAV } from '../appNav';

// Loaded after the page is up, so a slow phone shows the warning first.
const PlaceSheet = dynamic(() => import('@/features/places').then((m) => m.PlaceSheet), { ssr: false });
const MenuSheet = dynamic(() => import('@/features/settings').then((m) => m.MenuSheet), { ssr: false });
const DrillSheet = dynamic(() => import('@/features/settings').then((m) => m.DrillSheet), { ssr: false });

type SheetName = 'place' | 'menu' | 'drills' | null;
const ShellContext = createContext<{ openSheet: (name: Exclude<SheetName, null>) => void } | null>(null);

/** Lets any page open the place, menu or drill sheet. */
export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error('useShell must be used inside AppShell');
  return ctx;
}

function Brand() {
  const { t } = useLanguage();
  return (
    <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" className="shrink-0 rounded-full">
        <path d="M0 0h30v30H0z" fill="#0f5f73" />
        <circle cx="20.5" cy="9.5" r="3.8" fill="#ffd98a" />
        <path d="M0 19.5Q8 17.500 15 19T30 18.500V30H0z" fill="#a9dbe2" />
        <path d="M9.700 20.500l.5-10h1l.6 10zM10.700 3l1.200 3.200 3.300-.9-1.900 2.900 2.900 1.800-3.400.4.5 3.400-2.600-2.200-2.600 2.200.5-3.400-3.400-.4 2.900-1.800L6.200 5.300l3.300.9z" fill="#06222b" />
      </svg>
      <span className="truncate text-[15px] font-semibold leading-normal">{t.L('Cambodia weather', 'អាកាសធាតុកម្ពុជា')}</span>
    </Link>
  );
}

/** Version 2 frame: floating glass bars over the page. */
export function AppShell({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetName>(null);
  const shell = useMemo(() => ({ openSheet: setSheet }), []);
  const { t, lang, setLang } = useLanguage();
  const { scenario, setScenario } = useAppState();
  const [sheetsReady, setSheetsReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSheetsReady(true), 2500);
    return () => clearTimeout(id);
  }, []);
  const drill = scenario !== 'normal';
  const close = () => setSheet(null);

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-xl bg-surface px-4 py-3 focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4">
        {t.L('Skip to content', 'រំលងទៅមាតិកា')}
      </a>

      <header className="fixed inset-x-3 top-[max(10px,env(safe-area-inset-top))] z-40 lg:left-[260px] lg:right-6 lg:top-4">
        <div className="v2-glass flex h-14 items-center gap-1 rounded-[20px] pl-3 pr-1.5 lg:pl-1.5">
          <div className="min-w-0 flex-1 lg:hidden"><Brand /></div>
          <button
            type="button"
            onClick={() => setSheet('place')}
            aria-label={t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}
            className="v2-press flex h-11 min-w-11 items-center justify-center gap-2.5 rounded-2xl hover:bg-fg/8 lg:w-[360px] lg:justify-start lg:px-3"
          >
            <IconSearch size={20} />
            <span className="hidden text-[15px] lg:inline">{t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}</span>
          </button>
          <div className="hidden flex-1 lg:block" />
          <button
            type="button"
            onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
            lang={lang === 'kh' ? 'en' : 'km'}
            aria-label={lang === 'kh' ? 'Switch to English' : 'ប្ដូរទៅភាសាខ្មែរ'}
            className="v2-press h-11 min-w-11 rounded-2xl px-2 text-[14px] font-semibold hover:bg-fg/8"
          >
            {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
          </button>
          <button type="button" onClick={() => setSheet('menu')} aria-label={t.L('Display and more', 'ការបង្ហាញ និងផ្សេងៗ')} className="v2-press grid size-11 place-items-center rounded-2xl hover:bg-fg/8">
            <IconSliders size={20} />
          </button>
          <Link href="/sign-in" className="v2-press hidden h-11 items-center gap-2 rounded-2xl px-3 text-[14px] font-semibold hover:bg-fg/8 lg:flex">
            <IconUser size={18} /> {t.L('Sign in', 'ចូលគណនី')}
          </Link>
        </div>
        {drill && (
          <div role="status" className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-[#a3142a] pl-4 pr-1 text-white">
            <p className="py-1.5 text-[14px] font-semibold leading-snug">{t.L('DRILL, NOT REAL. No alert is sent.', 'សមយុទ្ធ មិនមែនពិត។ មិនមានការផ្ញើការព្រមានទេ។')}</p>
            <button type="button" onClick={() => setScenario('normal')} className="v2-press min-h-11 shrink-0 rounded-xl px-3 text-[14px] font-semibold underline underline-offset-4">
              {t.L('End drill', 'បញ្ចប់')}
            </button>
          </div>
        )}
      </header>

      <nav aria-label={t.L('Pages', 'ទំព័រ')} className="v2-glass fixed left-5 top-4 z-40 hidden w-[220px] rounded-[24px] p-3 lg:block">
        <div className="mb-3 px-1.5"><Brand /></div>
        <NavItems side warm={sheetsReady} />
      </nav>
      {/* In development the bar stops short on the right, leaving a slot for Next's "N" button (next.config.ts) so it never covers a tab. */}
      <nav aria-label={t.L('Pages', 'ទំព័រ')} className={`v2-glass fixed left-3 ${DEV_GAP ? 'right-[64px]' : 'right-3'} bottom-[max(10px,env(safe-area-inset-bottom))] z-40 rounded-[24px] p-1 lg:hidden`}>
        <NavItems warm={sheetsReady} />
      </nav>

      <ShellContext.Provider value={shell}>{children}</ShellContext.Provider>

      {(sheetsReady || sheet) && (
        <>
          <PlaceSheet open={sheet === 'place'} onClose={close} />
          <MenuSheet open={sheet === 'menu'} onClose={close} onDrills={() => setSheet('drills')} />
          <DrillSheet open={sheet === 'drills'} onClose={close} />
        </>
      )}
    </>
  );
}

/** Next shows its "N" button only in development; the phone tab bar makes room for it there. */
const DEV_GAP = process.env.NODE_ENV === 'development';

/** `warm`: the page has settled, so the other pages may load in the background. */
function NavItems({ side = false, warm }: { side?: boolean; warm: boolean }) {
  const { t } = useLanguage();
  const path = usePathname();
  if (side) {
    return (
      <ul className="space-y-1">
        {APP_NAV.map(({ href, label, icon: Icon }) => {
          const on = href === path;
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={warm ? undefined : false}
                aria-current={on ? 'page' : undefined}
                className={`v2-press flex min-h-12 items-center gap-3 rounded-[18px] px-3 text-[15px] font-medium ${
                  on ? 'bg-surface text-accent shadow-[0_1px_3px_rgb(8_28_38/0.18)]' : 'text-fg hover:bg-fg/8'
                }`}
              >
                <Icon size={20} />
                <span className="whitespace-nowrap">{t.pick(label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }
  // Phone tab bar. Each tab starts from its label's width (flex-auto), so a long label ("Provinces", "ទំព័រដើម")
  // borrows room from short ones ("Map"); spare room is shared evenly. The pill sits behind the icon only, so
  // tabs of different widths still look the same. Labels scale with the screen: 10.5px at 320px, 12.5px from 400px.
  return (
    <ul className="flex">
      {APP_NAV.map(({ href, label, mobileLabel, icon: Icon }) => {
        const on = href === path;
        return (
          <li key={href} className="min-w-0 flex-auto">
            <Link
              href={href}
              prefetch={warm ? undefined : false}
              aria-current={on ? 'page' : undefined}
              aria-label={mobileLabel ? t.pick(label) : undefined}
              className={`v2-press group flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-[18px] px-1 font-medium leading-tight hover:bg-fg/8 ${on ? 'text-accent' : 'text-fg'}`}
            >
              <span className={`grid h-7 w-full max-w-12 place-items-center rounded-full transition-colors ${on ? 'bg-surface shadow-[0_1px_3px_rgb(8_28_38/0.18)]' : ''}`}>
                <Icon size={20} />
              </span>
              <span className={`w-full truncate text-center text-[clamp(10.5px,3.15vw,12.5px)] ${on ? 'font-semibold' : ''}`}>
                {t.pick(mobileLabel ?? label)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
