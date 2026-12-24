'use client';

import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DURATION_REVEAL, MOTION_EASE } from './tokens';

interface AnimatedDialogProps {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
}

/** Smooth scale + fade (0.97 -> 1, 200ms) for modals and drawers. */
export function AnimatedDialog({ open, onClose, children, className = '' }: AnimatedDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION_REVEAL, ease: MOTION_EASE }}
            onClick={onClose}
            className="fixed inset-0 bg-[#06141b]/55 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: DURATION_REVEAL, ease: MOTION_EASE }}
            className={`relative z-10 w-full rounded-3xl ${className}`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export { AnimatedDialog as AnimatedSheet };
