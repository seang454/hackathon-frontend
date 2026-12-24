'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DURATION_TAB_PANEL, DURATION_TAB_PILL, MOTION_EASE } from './tokens';

interface AnimatedTabPanelProps {
  /** Unique key of the currently active tab. */
  activeKey: string;
  /** Zero-based index of the active tab used to determine horizontal slide direction. */
  index: number;
  /** Smoothly animate container height when switching between differently sized panels. */
  animateHeight?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Directional tab panel transition with optional smooth height morphing.
 * Pairs with <SlidingPillTabs> and respects <MotionConfig reducedMotion="user">.
 */
export function AnimatedTabPanel({
  activeKey,
  index,
  animateHeight = true,
  className = '',
  children,
}: AnimatedTabPanelProps) {
  const reduce = useReducedMotion();
  const prevRef = useRef({ index, direction: 1 });
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');

  if (prevRef.current.index !== index) {
    prevRef.current = {
      index,
      direction: index > prevRef.current.index ? 1 : -1,
    };
  }
  const direction = prevRef.current.direction;

  useEffect(() => {
    if (!animateHeight || !contentRef.current || typeof ResizeObserver === 'undefined') {
      setHeight('auto');
      return;
    }
    const el = contentRef.current;
    const observer = new ResizeObserver((entries) => {
      const nextHeight = entries[0]?.borderBoxSize?.[0]?.blockSize ?? el.getBoundingClientRect().height;
      if (nextHeight > 0) setHeight(Math.ceil(nextHeight));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [animateHeight]);

  const panelVariants = {
    enter: (dir: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: dir * 10 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: dir * -10 }),
  };

  const inner = (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <motion.div
        key={activeKey}
        custom={direction}
        variants={panelVariants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: reduce ? 0.08 : DURATION_TAB_PANEL, ease: MOTION_EASE }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );

  if (!animateHeight) {
    return <div className={`overflow-x-clip ${className}`}>{inner}</div>;
  }

  return (
    <motion.div
      animate={{ height }}
      transition={reduce ? { duration: 0 } : { duration: DURATION_TAB_PILL, ease: MOTION_EASE }}
      className={`overflow-hidden ${className}`}
    >
      {/* Subtle 2px buffer preserves input focus rings inside overflow-hidden during height morph */}
      <div ref={contentRef} className="px-0.5 py-0.5">
        {inner}
      </div>
    </motion.div>
  );
}
