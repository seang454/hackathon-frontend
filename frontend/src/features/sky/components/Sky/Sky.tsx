'use client';
import { memo, useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Scene } from '../../lib/scene';
import { Landscape } from '../Landscape';
import s from './Sky.module.css';

/** Decorative sky behind the top of Home. Scenes cross-fade; a new scene can arrive mid-fade.
 *  Motion stops off screen, with reduced motion, on weak phones, and from the Display menu. */
export const Sky = memo(function Sky({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (el.dataset.paused = String(!e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={s.sky} aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={`${scene.weather}-${scene.time}`}
          className={s.scene}
          data-weather={scene.weather}
          data-time={scene.time}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.2 : 0.9, ease: 'easeInOut' }}
        >
          <div className={s.stars} />
          <div className={s.light} />
          <div className={`${s.drift} ${s.c1}`}><Cloud /></div>
          <div className={`${s.drift} ${s.c2}`}><Cloud flip /></div>
          <div className={`${s.drift} ${s.c3}`}><Cloud /></div>
          <div className={`${s.drift} ${s.c4}`}><Cloud flip /></div>
          <div className={s.land}>
            <Landscape rainy={scene.weather === 'rain' || scene.weather === 'storm'} />
          </div>
          <div className={s.rain}><i /><i /></div>
        </motion.div>
      </AnimatePresence>
      <div className={s.fade} />
    </div>
  );
});

/** Soft cloud: lit from above, shaded underneath. Blurred once by the browser, then only moved. */
function Cloud({ flip = false }: { flip?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 400 170" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="20" y2="140">
          <stop offset="0" stopColor="var(--cl)" />
          <stop offset="1" stopColor="var(--cl2)" />
        </linearGradient>
        <filter id={`${id}b`} x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <g fill={`url(#${id}g)`} filter={`url(#${id}b)`}>
        <ellipse cx="200" cy="108" rx="168" ry="26" />
        <ellipse cx="128" cy="84" rx="58" ry="38" />
        <ellipse cx="196" cy="66" rx="64" ry="46" />
        <ellipse cx="266" cy="82" rx="56" ry="36" />
        <ellipse cx="318" cy="102" rx="46" ry="22" />
        <ellipse cx="78" cy="102" rx="44" ry="22" />
      </g>
    </svg>
  );
}
