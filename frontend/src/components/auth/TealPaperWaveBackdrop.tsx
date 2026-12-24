'use client';

import { motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from '@/components/motion';

/**
 * Multi-layered sculptural teal paper-cut wave illustration for the auth brand panel.
 * - Desktop (lg+): covers ~40% of the right side of the left panel with deep,
 *   asymmetrical cubic Bézier S-curves and realistic directional paper-cut shadows,
 *   terminating seamlessly in var(--c-card) to carve into the right form panel.
 * - Mobile (<lg): deep horizontal paper-cut waves along the bottom edge.
 */
export function TealPaperWaveBackdrop() {
  const reduce = useReducedMotion();

  return (
    <>
      {/* Subtle vertical depth wash over the calm deep-teal text zone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, #052629 0%, #062E32 55%, #07363B 100%)',
        }}
      />

      {/* Desktop right-side sculptural layered paper-cut waves (~40% width) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 800"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[40%] lg:block"
      >
        <defs>
          <filter id="paper-cut-deep" x="-30%" y="-5%" width="160%" height="110%">
            <feDropShadow dx="-8" dy="5" stdDeviation="9" floodColor="#021417" floodOpacity="0.46" />
          </filter>
          <filter id="paper-cut-mid" x="-30%" y="-5%" width="160%" height="110%">
            <feDropShadow dx="-9" dy="4" stdDeviation="10" floodColor="#021417" floodOpacity="0.42" />
          </filter>
          <filter id="paper-cut-edge" x="-35%" y="-5%" width="170%" height="110%">
            <feDropShadow dx="-10" dy="4" stdDeviation="11" floodColor="#021417" floodOpacity="0.34" />
          </filter>
        </defs>

        {/* Layer 1: Deep teal (#0A464C) — broadest sweeping S-bend */}
        <motion.path
          d="M 86 0 C 18 110, 14 235, 118 355 S 194 535, 58 675 C 18 725, 36 768, 92 800 L 244 800 L 244 0 Z"
          fill="#0A464C"
          filter="url(#paper-cut-deep)"
          initial={reduce ? false : { opacity: 0.78, x: 12 }}
          animate={reduce ? { opacity: 1, x: 0 } : { opacity: 1, x: [0, -5, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.5, ease: MOTION_EASE },
                  x: { duration: 15, repeat: Infinity, ease: 'easeInOut' },
                }
          }
        />

        {/* Layer 2: Mid-deep teal (#0F626A) — offset phase crest & valley */}
        <motion.path
          d="M 128 0 C 194 98, 60 218, 80 350 S 212 518, 114 665 C 74 726, 98 768, 140 800 L 244 800 L 244 0 Z"
          fill="#0F626A"
          filter="url(#paper-cut-mid)"
          initial={reduce ? false : { opacity: 0.82, x: 14 }}
          animate={reduce ? { opacity: 1, x: 0 } : { opacity: 1, x: [0, -6, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.55, delay: 0.06, ease: MOTION_EASE },
                  x: { duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
                }
          }
        />

        {/* Layer 3: Luminous teal (#16818B) — counter-sweeping sculptural bend */}
        <motion.path
          d="M 166 0 C 102 115, 218 240, 152 380 S 86 558, 178 688 C 208 730, 196 770, 170 800 L 244 800 L 244 0 Z"
          fill="#16818B"
          filter="url(#paper-cut-mid)"
          initial={reduce ? false : { opacity: 0.86, x: 10 }}
          animate={reduce ? { opacity: 1, x: 0 } : { opacity: 1, x: [0, -4, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.6, delay: 0.12, ease: MOTION_EASE },
                  x: { duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 0.8 },
                }
          }
        />

        {/* Layer 4: Foreground cut-out matching the right form panel surface (var(--c-card)) */}
        <path
          d="M 206 0 C 148 122, 234 258, 196 408 S 148 595, 214 716 C 228 748, 226 778, 212 800 L 246 800 L 246 0 Z"
          fill="var(--c-card)"
          filter="url(#paper-cut-edge)"
        />
      </svg>

      {/* Mobile bottom-edge sculptural horizontal paper-cut waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 block h-full w-full lg:hidden"
      >
        <defs>
          <filter id="paper-cut-h" x="-5%" y="-25%" width="110%" height="150%">
            <feDropShadow dx="0" dy="-5" stdDeviation="6" floodColor="#021417" floodOpacity="0.42" />
          </filter>
        </defs>

        {/* Layer 1: #0A464C */}
        <motion.path
          d="M 0 144 C 125 104, 240 186, 385 134 S 525 148, 600 138 L 600 222 L 0 222 Z"
          fill="#0A464C"
          filter="url(#paper-cut-h)"
          initial={reduce ? false : { opacity: 0.8, y: 6 }}
          animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, 3, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.45, ease: MOTION_EASE },
                  y: { duration: 13, repeat: Infinity, ease: 'easeInOut' },
                }
          }
        />

        {/* Layer 2: #0F626A */}
        <motion.path
          d="M 0 166 C 145 196, 265 126, 415 168 S 545 144, 600 162 L 600 222 L 0 222 Z"
          fill="#0F626A"
          filter="url(#paper-cut-h)"
          initial={reduce ? false : { opacity: 0.85, y: 8 }}
          animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, 2.5, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.5, delay: 0.06, ease: MOTION_EASE },
                  y: { duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
                }
          }
        />

        {/* Layer 3: #16818B */}
        <path
          d="M 0 184 C 165 154, 295 208, 455 174 S 555 186, 600 180 L 600 222 L 0 222 Z"
          fill="#16818B"
          filter="url(#paper-cut-h)"
        />

        {/* Layer 4: Foreground cut-out matching form surface */}
        <path
          d="M 0 202 C 175 182, 315 220, 475 194 S 565 202, 600 198 L 600 224 L 0 224 Z"
          fill="var(--c-card)"
        />
      </svg>
    </>
  );
}
