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
  return (
    <div className={s.page} data-home={path === '/' || undefined} data-drill={drill || undefined}>
      <Sky scene={scene} />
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
