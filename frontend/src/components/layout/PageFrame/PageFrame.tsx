'use client';
import { useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { AppShell } from '@/components/layout/AppShell';
import { Sky } from '@/features/sky';
import { useWeather, WeatherProvider } from '@/providers/WeatherProvider';
import s from './PageFrame.module.css';

/** Stays in place while pages change, so the bars, sheets and sky never restart. */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <WeatherProvider>
      <AppShell>
        <Frame>{children}</Frame>
      </AppShell>
    </WeatherProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { scene, drill } = useWeather();
  const path = usePathname();
  const reduce = useReducedMotion();
  const first = useRef(path);
  const arriving = first.current !== path;
  if (arriving) first.current = '';
  const standalone = path === '/sign-in' || path === '/chat' || path === '/billing' || path === '/radar';
  const noSidebar = path === '/';
  return (
    <div
      className={s.page}
      data-home={path === '/overview' || undefined}
      data-standalone={standalone || undefined}
      data-nosidebar={noSidebar || undefined}
      data-drill={drill || undefined}
    >
      <div className="print:hidden"><Sky scene={scene} /></div>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden print:hidden">
        <div className="absolute -left-24 top-40 h-96 w-96 rounded-full bg-cyan-400/18 blur-3xl" />
        <div className="absolute -right-24 bottom-12 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl" />
      </div>
      <motion.main
        key={path}
        id="main"
        className={s.main}
        initial={arriving ? { opacity: 0, y: reduce ? 0 : 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={reduce ? { duration: 0.15 } : { type: 'spring', bounce: 0, duration: 0.4 }}
      >
        {children}
      </motion.main>
    </div>
  );
}
