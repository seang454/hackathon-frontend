'use client';

import { AnimatePresence, motion } from 'motion/react';
import { DURATION_FAST, MOTION_EASE } from './tokens';

interface AnimatedNumberProps {
  value: string | number;
  className?: string;
}

/** Smooth tabular-nums transition when live data/metrics update. */
export function AnimatedNumber({ value, className = '' }: AnimatedNumberProps) {
  const display = String(value);
  return (
    <span className={`inline-block tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={display}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: DURATION_FAST, ease: MOTION_EASE }}
          className="inline-block"
        >
          {display}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
