'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useAppState } from '@/providers/AppStateProvider';
import { useWeather } from '@/providers/WeatherProvider';
import { IconMap, IconPin, IconSearch, IconSliders, IconUser } from '@/components/ui/Icons';
import { APP_NAV } from '../appNav';

const HOME_PILL_NAV = [
  { href: '/', label: { en: 'Home', kh: 'ទំព័រដើម' }, icon: 'home' },
  { href: '/analytics', label: { en: 'Dashboard', kh: 'ផ្ទាំងគ្រប់គ្រង' }, icon: 'dashboard' },
  { href: '/radar', label: { en: 'Live Radar', kh: 'រ៉ាដាផ្ទាល់' }, icon: 'radar' },
  { href: '/map', label: { en: 'Map', kh: 'ផែនទី' }, icon: 'map' },
  { href: '/chat', label: { en: 'AI Chat', kh: 'ជំនួយការ AI' }, icon: 'chat' },
] as const;

function PillIcon({ name }: { name: (typeof HOME_PILL_NAV)[number]['icon']; active?: boolean }) {
  const cls = 'shrink-0';
  if (name === 'home') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
      </svg>
    );
  }
  if (name === 'dashboard') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    );
  }
  if (name === 'radar') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
        <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
      </svg>
    );
  }
  if (name === 'map') return <IconMap size={17} className={cls} />;
  if (name === 'chat') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
        <path d="M12 3l1.9 4.7L18.5 9.5l-4.6 1.8L12 16l-1.9-4.7-4.6-1.8 4.6-1.8z" />
        <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
      </svg>
    );
  }
  return <IconUser size={17} className={cls} />;
}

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
        <span className="block truncate text-[15px] font-semibold leading-normal">
          <span className="max-[420px]:sr-only min-[460px]:hidden">{t.L('Weather', 'អាកាសធាតុ')}</span>
          <span className="hidden min-[460px]:inline">{t.L('Cambodia weather', 'អាកាសធាតុកម្ពុជា')}</span>
        </span>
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
  const reduce = useReducedMotion();
  const standalone = pathname === '/sign-in' || pathname === '/chat' || pathname === '/billing' || pathname === '/radar';
  const isHome = pathname === '/';
  const [sheet, setSheet] = useState<SheetName>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [hoveredPill, setHoveredPill] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const shell = useMemo(() => ({ openSheet: setSheet }), []);
  const { t, lang, setLang } = useLanguage();
  const { scenario, setScenario, session, locating, locateError, clearLocateError, detectLocation } = useAppState();
  const { commune } = useWeather();
  const [sheetsReady, setSheetsReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSheetsReady(true), 2500);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const threshold = Math.max(40, Math.min(window.innerHeight * 0.2, maxScroll * 0.2));
      setScrolled(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  const drill = scenario !== 'normal';
  const close = () => setSheet(null);

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-xl bg-surface px-4 py-3 focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4">
        {t.L('Skip to content', 'រំលងទៅមាតិកា')}
      </a>

      {!standalone && (
        <motion.header
          initial={reduce ? false : { opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className={`fixed z-40 transition-all duration-300 ease-out ${
            scrolled
              ? isHome
                ? 'inset-x-4 top-[max(14px,env(safe-area-inset-top))] lg:inset-x-10 lg:top-4'
                : 'inset-x-4 top-[max(14px,env(safe-area-inset-top))] lg:inset-x-4 lg:top-4'
              : 'inset-x-0 top-0'
          }`}
        >
        {isHome ? (
          <div
            data-scrolled={scrolled}
            className={`liquid-glass-bar mx-auto flex items-center justify-between gap-2 transition-all duration-300 ease-out ${
              scrolled
                ? 'h-14 max-w-[1180px] rounded-full px-2.5'
                : 'h-16 w-full max-w-none rounded-none border-x-0 border-t-0 px-4 sm:px-6 lg:px-10'
            }`}
          >
            {/* Left: Brand + Search */}
            <div className="flex min-w-0 items-center gap-1.5">
              <div className={`min-w-0 pr-1 transition-colors ${scrolled ? 'text-fg' : 'text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]'}`}><Brand /></div>
              <motion.button
                type="button"
                whileHover={reduce ? undefined : { scale: 1.04 }}
                whileTap={reduce ? undefined : { scale: 0.95 }}
                onClick={() => setSheet('place')}
                aria-label={t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}
                title={t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}
                className={`flex h-9 items-center gap-2 rounded-full px-3 text-[13.5px] font-medium transition-colors ${
                  scrolled
                    ? 'bg-fg/[0.06] text-fg2 hover:bg-fg/12 hover:text-fg'
                    : 'border border-white/20 bg-white/12 text-white hover:bg-white/22'
                }`}
              >
                <IconSearch size={16} className="shrink-0" />
                <span className="hidden xl:inline">{t.L('Search…', 'ស្វែងរក…')}</span>
              </motion.button>
            </div>

            {/* Center: Liquid Glass Floating Pill Navigation */}
            <nav
              aria-label={t.L('Primary navigation', 'ម៉ឺនុយចម្បង')}
              onMouseLeave={() => setHoveredPill(null)}
              className="hidden h-10 items-center gap-1 rounded-full lg:flex"
            >
              {HOME_PILL_NAV.map((item) => {
                const isActive = pathname === item.href;
                const showBubble = hoveredPill ? hoveredPill === item.href : isActive;
                const label = t.pick(item.label);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => setHoveredPill(item.href)}
                    className={`relative flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] transition-colors ${
                      showBubble
                        ? 'font-semibold text-fg'
                        : scrolled
                          ? 'font-medium text-fg2 hover:text-fg'
                          : 'font-medium text-white/90 hover:text-white'
                    }`}
                  >
                    {showBubble && (
                      <motion.span
                        layoutId="liquid-nav-pill"
                        transition={reduce ? { duration: 0.1 } : { type: 'spring', stiffness: 380, damping: 30 }}
                        className="liquid-glass-pill pointer-events-none absolute inset-0 rounded-full"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <PillIcon name={item.icon} active={showBubble} />
                      <span className="whitespace-nowrap">{label}</span>
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* Right: Locate me + Language + Display */}
            <div className="flex shrink-0 items-center gap-1">
              <motion.button
                type="button"
                whileHover={reduce ? undefined : { scale: 1.04 }}
                whileTap={reduce ? undefined : { scale: 0.95 }}
                onClick={() => void detectLocation()}
                disabled={locating}
                aria-label={t.L('Detect my current location', 'រកទីតាំងបច្ចុប្បន្នរបស់ខ្ញុំ')}
                title={t.L('Detect my current GPS location', 'រកទីតាំង GPS បច្ចុប្បន្នរបស់ខ្ញុំ')}
                className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold transition-colors disabled:opacity-60 sm:px-3.5 ${
                  scrolled
                    ? 'bg-accent/12 text-accent hover:bg-accent/20'
                    : 'border border-white/25 bg-white/14 text-white backdrop-blur-md hover:bg-white/24'
                }`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={locating ? 'animate-spin' : ''}>
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                  <circle cx="12" cy="12" r="7" />
                </svg>
                <span className="hidden sm:inline">{locating ? t.L('Locating…', 'កំពុងរក…') : t.L('Locate me', 'ទីតាំងខ្ញុំ')}</span>
              </motion.button>
              <motion.button
                type="button"
                whileHover={reduce ? undefined : { scale: 1.05 }}
                whileTap={reduce ? undefined : { scale: 0.94 }}
                onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
                lang={lang === 'kh' ? 'en' : 'km'}
                aria-label={lang === 'kh' ? 'Switch to English' : 'ប្ដូរទៅភាសាខ្មែរ'}
                className={`h-9 min-w-9 rounded-full px-2.5 text-[13px] font-semibold transition-colors ${
                  scrolled ? 'text-fg hover:bg-fg/10' : 'text-white hover:bg-white/15'
                }`}
              >
                {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
              </motion.button>
              <motion.button
                type="button"
                whileHover={reduce ? undefined : { scale: 1.05 }}
                whileTap={reduce ? undefined : { scale: 0.94 }}
                onClick={() => setSheet('menu')}
                aria-label={t.L('Display and more', 'ការបង្ហាញ និងផ្សេងៗ')}
                className={`grid size-9 place-items-center rounded-full transition-colors ${
                  scrolled ? 'text-fg hover:bg-fg/10' : 'text-white hover:bg-white/15'
                }`}
              >
                <IconSliders size={17} />
              </motion.button>
              <motion.div whileHover={reduce ? undefined : { scale: 1.05 }} whileTap={reduce ? undefined : { scale: 0.94 }}>
                <Link
                  href="/sign-in"
                  aria-label={session?.fullName ? t.L('Profile', 'គណនី') : t.L('Sign in / Register', 'ចូលគណនី / បង្កើតគណនី')}
                  className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${
                    scrolled
                      ? 'bg-accent text-on-accent'
                      : 'border border-white/25 bg-white/16 text-white backdrop-blur-md hover:bg-white/25'
                  }`}
                >
                  <IconUser size={15} />
                  <span className="hidden sm:inline">{session?.fullName ? session.fullName.split(' ')[0] : t.L('Sign in', 'ចូល')}</span>
                </Link>
              </motion.div>
            </div>
          </div>
        ) : (
        <div
          data-scrolled={scrolled}
          className={`liquid-glass-bar flex items-center gap-1.5 transition-all duration-300 ease-out ${
            scrolled
              ? 'h-14 rounded-full px-2.5 lg:px-3.5'
              : 'h-16 w-full rounded-none border-x-0 border-t-0 px-3 sm:px-5 lg:px-6'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label={t.L('Open navigation menu', 'បើកម៉ឺនុយ')}
            className="grid size-10 shrink-0 place-items-center rounded-full text-fg transition-colors hover:bg-fg/10 lg:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="min-w-0 flex-1 lg:flex-none lg:pr-3"><Brand showTag /></div>
          <motion.button
            type="button"
            whileHover={reduce ? undefined : { scale: 1.015 }}
            whileTap={reduce ? undefined : { scale: 0.985 }}
            onClick={() => setSheet('place')}
            aria-label={t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}
            className="flex h-9 min-w-9 items-center justify-center gap-2 rounded-full bg-fg/[0.06] text-fg transition-colors hover:bg-fg/12 lg:w-[290px] lg:justify-start lg:px-3.5"
          >
            <IconSearch size={17} className="shrink-0 text-fg2" />
            <span className="hidden truncate text-[13.5px] text-fg2 lg:inline">{t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}</span>
          </motion.button>
          <div className="hidden flex-1 lg:block" />
          <motion.button
            type="button"
            whileHover={reduce ? undefined : { scale: 1.03 }}
            whileTap={reduce ? undefined : { scale: 0.96 }}
            onClick={() => void detectLocation()}
            disabled={locating}
            aria-label={t.L('Detect my current location', 'រកទីតាំងបច្ចុប្បន្នរបស់ខ្ញុំ')}
            title={t.L('Detect my current GPS location', 'រកទីតាំង GPS បច្ចុប្បន្នរបស់ខ្ញុំ')}
            className="flex h-9 items-center gap-1.5 rounded-full bg-accent/12 px-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/20 disabled:opacity-60 sm:px-3.5"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={locating ? 'animate-spin' : ''}>
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <circle cx="12" cy="12" r="7" />
            </svg>
            <span className="hidden md:inline">{locating ? t.L('Locating…', 'កំពុងរក…') : t.L('Locate me', 'ទីតាំងខ្ញុំ')}</span>
          </motion.button>
          <motion.button
            type="button"
            whileHover={reduce ? undefined : { scale: 1.05 }}
            whileTap={reduce ? undefined : { scale: 0.94 }}
            onClick={() => setLang(lang === 'kh' ? 'en' : 'kh')}
            lang={lang === 'kh' ? 'en' : 'km'}
            aria-label={lang === 'kh' ? 'Switch to English' : 'ប្ដូរទៅភាសាខ្មែរ'}
            className="h-9 min-w-9 rounded-full px-2.5 text-[13px] font-semibold transition-colors hover:bg-fg/10"
          >
            {lang === 'kh' ? 'EN' : 'ខ្មែរ'}
          </motion.button>
          <motion.button
            type="button"
            whileHover={reduce ? undefined : { scale: 1.05 }}
            whileTap={reduce ? undefined : { scale: 0.94 }}
            onClick={() => setSheet('menu')}
            aria-label={t.L('Display and more', 'ការបង្ហាញ និងផ្សេងៗ')}
            className="grid size-9 place-items-center rounded-full transition-colors hover:bg-fg/10"
          >
            <IconSliders size={18} />
          </motion.button>
          <motion.div whileHover={reduce ? undefined : { scale: 1.03 }} whileTap={reduce ? undefined : { scale: 0.96 }}>
            <Link
              href="/sign-in"
              aria-label={session?.fullName ? t.L('Profile', 'គណនី') : t.L('Sign in / Register', 'ចូលគណនី / បង្កើតគណនី')}
              className="flex h-9 items-center gap-1.5 rounded-full bg-fg/[0.06] px-3 text-[13px] font-semibold transition-colors hover:bg-fg/12"
            >
              <IconUser size={16} />
              <span className="hidden sm:inline">{session?.fullName ? session.fullName.split(' ')[0] : t.L('Sign in', 'ចូលគណនី')}</span>
            </Link>
          </motion.div>
        </div>
        )}
        <AnimatePresence>
          {locateError && (
            <motion.div
              role="status"
              initial={reduce ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="v2-glass mt-2 flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-amber-500/35 px-4 py-1.5 text-[13.5px] font-medium text-fg"
            >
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
            </motion.div>
          )}
        </AnimatePresence>
        {drill && (
          <div role="status" className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-[#a3142a] pl-4 pr-1 text-white">
            <p className="py-1.5 text-[14px] font-semibold leading-snug">{t.L('DRILL, NOT REAL. No alert is sent.', 'សមយុទ្ធ មិនមែនពិត។ មិនមានការផ្ញើការព្រមានទេ។')}</p>
            <button type="button" onClick={() => setScenario('normal')} className="v2-press min-h-11 shrink-0 rounded-xl px-3 text-[14px] font-semibold underline underline-offset-4">
              {t.L('End drill', 'បញ្ចប់')}
            </button>
          </div>
        )}
        </motion.header>
      )}

      {!standalone && (
        <>
          {!isHome && (
            <nav
              aria-label={t.L('Pages', 'ទំព័រ')}
              className="v2-glass fixed bottom-4 left-4 top-[84px] z-40 hidden w-[232px] flex-col rounded-[26px] p-3.5 lg:flex"
            >
        <div className="flex-1 overflow-y-auto pr-0.5">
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
          )}
      <nav aria-label={t.L('Pages', 'ទំព័រ')} className="v2-glass fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 rounded-[24px] p-1 lg:hidden">
        {isHome ? (
          <ul className="flex">
            {HOME_PILL_NAV.map((item) => {
              const isDashboard = item.icon === 'dashboard';
              const on = isDashboard ? mobileDrawerOpen : pathname === item.href;
              const cls = `v2-press relative flex min-h-[54px] w-full flex-col items-center justify-center rounded-[16px] text-[12px] font-medium leading-normal transition-colors ${
                on
                  ? 'bg-surface/90 text-accent shadow-[0_4px_14px_-4px_rgb(8_28_38/0.22)] ring-1 ring-hair'
                  : 'text-fg hover:bg-fg/8'
              }`;
              return (
                <li key={item.href} className="min-w-0 flex-1">
                  {isDashboard ? (
                    <button
                      type="button"
                      onClick={() => setMobileDrawerOpen(true)}
                      className={cls}
                    >
                      <PillIcon name={item.icon} active={on} />
                      <span className="w-full truncate px-0.5 text-center">{t.pick(item.label)}</span>
                    </button>
                  ) : (
                    <Link href={item.href} prefetch={sheetsReady ? undefined : false} aria-current={on ? 'page' : undefined} className={cls}>
                      <PillIcon name={item.icon} active={on} />
                      <span className="w-full truncate px-0.5 text-center">{t.pick(item.label)}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <NavItems warm={sheetsReady} />
        )}
      </nav>

      {/* Mobile / Tablet Slide-Out Full Sidebar Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.nav
              aria-label={t.L('All pages', 'ទំព័រទាំងអស់')}
              initial={reduce ? false : { x: -280 }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="v2-glass absolute inset-y-3 left-3 flex w-[264px] max-w-[82vw] flex-col rounded-[26px] p-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 border-b border-hair pb-3 pl-1 pr-1">
                <Brand showTag />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label={t.L('Close menu', 'បិទម៉ឺនុយ')}
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-well text-fg hover:bg-fg/10"
                >
                  ✕
                </button>
              </div>

              <div className="mt-3 flex-1 overflow-y-auto pr-0.5">
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-fg2">
                  {t.L('Dashboard & Tools', 'ផ្ទាំងគ្រប់គ្រង និងឧបករណ៍')}
                </p>
                <NavItems side warm={sheetsReady} onNavigate={() => setMobileDrawerOpen(false)} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-hair pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    setSheet('menu');
                  }}
                  className="v2-press flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-well px-2.5 text-[12px] font-semibold text-fg hover:bg-fg/10"
                >
                  <IconSliders size={15} />
                  <span className="truncate">{t.L('Display', 'ការបង្ហាញ')}</span>
                </button>
                <Link
                  href="/sign-in"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="v2-press flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-well px-2.5 text-[12px] font-semibold text-fg hover:bg-fg/10"
                >
                  <IconUser size={15} />
                  <span className="truncate">{session?.fullName ? session.fullName.split(' ')[0] : t.L('Sign in', 'ចូល')}</span>
                </Link>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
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
function NavItems({ side = false, warm, onNavigate }: { side?: boolean; warm: boolean; onNavigate?: () => void }) {
  const { t } = useLanguage();
  const { session } = useAppState();
  const path = usePathname();
  const isAdmin = session?.role === 'ROLE_ADMIN';
  const items = (side ? APP_NAV : APP_NAV.filter((item) => !item.desktopOnly)).filter(
    (item) => !item.adminOnly || isAdmin,
  );
  return (
    <ul className={side ? 'space-y-1' : 'flex'}>
      {items.map(({ href, label, mobileLabel, icon: Icon }) => {
        const on = href === path;
        return (
          <li key={href} className="min-w-0 flex-1">
            <Link
              href={href}
              onClick={onNavigate}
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
