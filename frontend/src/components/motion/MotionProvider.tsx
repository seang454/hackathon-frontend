'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { DURATION_BASE, MOTION_EASE } from './tokens';

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION_BASE, ease: MOTION_EASE }}>
      {children}
    </MotionConfig>
  );
}
