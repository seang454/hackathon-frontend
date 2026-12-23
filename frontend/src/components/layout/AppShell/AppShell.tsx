'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { IconPin, IconSearch, IconSliders, IconUser } from '@/components/ui/Icons';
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

function Brand({ showTag = false }: { showTag?: boolean }) {
  const { t } = useLanguage();
  return (
    <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl">
      <svg width="32" height="32" viewBox="0 0 30 30" aria-hidden="true" className="shrink-0 rounded-full shadow-sm">
        <path d="M0 0h30v30H0z" fill="#0f5f73" />
        <circle cx="20.5" cy="9.5" r="3.8" fill="#ffd98a" />
        <path d="M0 19.5Q8 17.500 15 19T30 18.500V30H0z" fill="#a9dbe2" />
        <path d="M9.700 20.500l.5-10h1l.6 10zM10.700 3l1.200 3.200 3.300-.9-1.900 2.900 2.900 1.800-3.400.4.5 3.400-2.600-2.200-2.600 2.200.5-3.400-3.400-.4 2.900-1.800L6.200 5.300l3.300.9z" fill="#06222b" />
      </svg>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold leading-tight">{t.L('Cambodia weather', 'អាកាសធាតុកម្ពុជា')}</span>
        {showTag && (
          <span className="block truncate text-[11px] font-medium text-fg2">
            {t.L('Live weather · AI Advisor', 'អាកាសធាតុផ្ទាល់ · AI')}
          </span>
        )}
      </span>
    </Link>
  );
}

/** Version 2 frame: floating glass bars over the page. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const standalone = pathname === '/sign-in' || pathname === '/chat' || pathname === '/billing';
  const [sheet, setSheet] = useState<SheetName>(null);
  const shell = useMemo(() => ({ openSheet: setSheet }), []);
  const { t, lang, setLang } = useLanguage();
  const { scenario, setScenario, session, locating, locateError, clearLocateError, detectLocation } = useAppState();
  const { commune } = useWeather();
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

      {!standalone && (
        <header className="fixed inset-x-3 top-[max(10px,env(safe-area-inset-top))] z-40 lg:left-[264px] lg:right-6 lg:top-4">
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
            onClick={() => void detectLocation()}
            disabled={locating}
            aria-label={t.L('Detect my current location', 'រកទីតាំងបច្ចុប្បន្នរបស់ខ្ញុំ')}
            title={t.L('Detect my current GPS location', 'រកទីតាំង GPS បច្ចុប្បន្នរបស់ខ្ញុំ')}
            className="v2-press flex h-11 items-center gap-1.5 rounded-2xl bg-accent/10 px-2.5 text-[14px] font-semibold text-accent transition hover:bg-accent/15 disabled:opacity-60 sm:px-3.5"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={locating ? 'animate-spin' : ''}>
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <circle cx="12" cy="12" r="7" />
            </svg>
            <span className="hidden sm:inline">{locating ? t.L('Locating…', 'កំពុងរក…') : t.L('Locate me', 'ទីតាំងខ្ញុំ')}</span>
          </button>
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
        {locateError && (
          <div role="status" className="v2-glass mt-2 flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-amber-500/35 px-4 py-1.5 text-[13.5px] font-medium text-fg">
            <p className="leading-snug">
              {locateError === 'denied'
                ? t.L('Location permission denied. Allow location access in your browser.', 'បានបដិសេធសិទ្ធិទីតាំង។ សូមអនុញ្ញាតទីតាំងក្នុង Browser របស់អ្នក។')
                : locateError === 'unsupported'
                  ? t.L('This browser does not support GPS location.', 'Browser នេះមិនគាំទ្រទីតាំង GPS ទេ។')
                  : t.L('Could not detect your current location. Please try again.', 'មិនអាចរកទីតាំងបច្ចុប្បន្នបានទេ។ សូមសាកម្ដងទៀត។')}
            </p>
            <button type="button" onClick={clearLocateError} aria-label={t.L('Close', 'បិទ')} className="v2-press min-h-9 shrink-0 rounded-xl px-2.5 text-[13px] font-semibold text-fg2 hover:bg-fg/8 hover:text-fg">
              ✕
            </button>
          </div>
        )}
        {drill && (
          <div role="status" className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-[#a3142a] pl-4 pr-1 text-white">
            <p className="py-1.5 text-[14px] font-semibold leading-snug">{t.L('DRILL, NOT REAL. No alert is sent.', 'សមយុទ្ធ មិនមែនពិត។ មិនមានការផ្ញើការព្រមានទេ។')}</p>
            <button type="button" onClick={() => setScenario('normal')} className="v2-press min-h-11 shrink-0 rounded-xl px-3 text-[14px] font-semibold underline underline-offset-4">
              {t.L('End drill', 'បញ្ចប់')}
            </button>
          </div>
        )}
        </header>
      )}

      {!standalone && (
        <>
          <nav
            aria-label={t.L('Pages', 'ទំព័រ')}
            className="v2-glass fixed inset-y-4 left-4 z-40 hidden w-[232px] flex-col rounded-[26px] p-3.5 lg:flex"
          >
        <div className="border-b border-hair pb-3.5 pl-1 pr-1">
          <Brand showTag />
        </div>

        <div className="mt-3 flex-1 overflow-y-auto pr-0.5">
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-fg2">
            {t.L('Navigation', 'ម៉ឺនុយ')}
          </p>
          <NavItems side warm={sheetsReady} />
        </div>

        <div className="mt-3 space-y-2 border-t border-hair pt-3">
          <button
            type="button"
            onClick={() => setSheet('place')}
            className="v2-press flex w-full items-center gap-2.5 rounded-2xl bg-well px-3 py-2.5 text-left transition-colors hover:bg-fg/10"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-surface/80 text-accent shadow-xs">
              <IconPin size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold leading-tight text-fg">
                {commune ? t.pick(commune) : t.L('Choose place', 'ជ្រើសទីតាំង')}
              </span>
              <span className="block truncate text-[11px] text-fg2">
                {commune ? t.pick(commune.province) : t.L('Change commune', 'ប្ដូរឃុំ សង្កាត់')}
              </span>
            </span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setSheet('menu')}
              className="v2-press flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-well px-2.5 text-[12px] font-semibold text-fg transition-colors hover:bg-fg/10"
            >
              <IconSliders size={15} />
              <span className="truncate">{t.L('Display', 'ការបង្ហាញ')}</span>
            </button>
            <Link
              href="/sign-in"
              className="v2-press flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-well px-2.5 text-[12px] font-semibold text-fg transition-colors hover:bg-fg/10"
            >
              <IconUser size={15} />
              <span className="truncate">{session?.fullName ? session.fullName.split(' ')[0] : t.L('Sign in', 'ចូល')}</span>
            </Link>
          </div>
        </div>
      </nav>
      <nav aria-label={t.L('Pages', 'ទំព័រ')} className="v2-glass fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 rounded-[24px] p-1 lg:hidden">
        <NavItems warm={sheetsReady} />
      </nav>
        </>
      )}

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

/** `warm`: the page has settled, so the other pages may load in the background. */
function NavItems({ side = false, warm }: { side?: boolean; warm: boolean }) {
  const { t } = useLanguage();
  const path = usePathname();
  const items = side ? APP_NAV : APP_NAV.filter((item) => !item.desktopOnly);
  return (
    <ul className={side ? 'space-y-1' : 'flex'}>
      {items.map(({ href, label, mobileLabel, icon: Icon }) => {
        const on = href === path;
        return (
          <li key={href} className="min-w-0 flex-1">
            <Link
              href={href}
              prefetch={warm ? undefined : false}
              aria-current={on ? 'page' : undefined}
              aria-label={!side && mobileLabel ? t.pick(label) : undefined}
              className={`v2-press relative flex items-center rounded-[16px] font-medium transition-colors ${side ? 'min-h-11 gap-3 px-3 text-[14.5px]' : 'min-h-[54px] flex-col justify-center text-[13px] leading-normal'} ${
                on
                  ? 'bg-surface/90 text-accent shadow-[0_4px_14px_-4px_rgb(8_28_38/0.22)] ring-1 ring-hair'
                  : 'text-fg hover:bg-fg/8'
              }`}
            >
              {side && on && (
                <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-accent" />
              )}
              <Icon size={side ? 19 : 21} className={on ? 'text-accent' : 'text-fg2'} />
              <span className={side ? 'truncate' : 'w-full truncate px-0.5 text-center'}>
                {t.pick(!side && mobileLabel ? mobileLabel : label)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
