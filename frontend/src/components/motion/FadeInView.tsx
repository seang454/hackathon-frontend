'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { DURATION_REVEAL, MOTION_EASE } from './tokens';

interface FadeInViewProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/** Subtle section reveal (opacity 0->1, y 6px->0, 200ms, once). Use only on primary page sections. */
export function FadeInView({ children, className = '', delay = 0 }: FadeInViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: DURATION_REVEAL, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
