'use client';

import { motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from '@/components/motion';

/**
 * Multi-layered teal paper-cut wave illustration for the auth brand panel.
 * - Desktop (lg+): organic vertical curves sweeping down the right contour and
 *   terminating seamlessly in var(--c-card) to meet the form panel.
 * - Mobile (<lg): compact horizontal wave along the bottom edge of the top header.
 */
export function TealPaperWaveBackdrop() {
  const reduce = useReducedMotion();

  return (
    <>
      {/* Desktop right-edge layered paper-cut waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 800"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      >
        <defs>
          <linearGradient id="teal-wave-base" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#07353A" />
            <stop offset="55%" stopColor="#083D42" />
            <stop offset="100%" stopColor="#09454B" />
          </linearGradient>
          <filter id="paper-cut-shadow-v" x="-15%" y="-5%" width="130%" height="110%">
            <feDropShadow dx="-6" dy="4" stdDeviation="7" floodColor="#041E21" floodOpacity="0.34" />
          </filter>
          <filter id="paper-cut-shadow-edge-v" x="-20%" y="-5%" width="140%" height="110%">
            <feDropShadow dx="-8" dy="3" stdDeviation="9" floodColor="#03191C" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Calm deep teal base behind typography */}
        <rect width="600" height="800" fill="url(#teal-wave-base)" />

        {/* Layer 1: Deep teal (#0D565D) — sweeps gently through lower-right */}
        <motion.path
          d="M 455 0 C 395 155, 515 280, 440 455 C 375 605, 290 705, 345 800 L 600 800 L 600 0 Z"
          fill="#0D565D"
          filter="url(#paper-cut-shadow-v)"
          initial={reduce ? false : { opacity: 0.75, x: 14 }}
          animate={reduce ? { opacity: 1, x: 0 } : { opacity: 1, x: [0, -5, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.5, ease: MOTION_EASE },
                  x: { duration: 14, repeat: Infinity, ease: 'easeInOut' },
                }
          }
        />

        {/* Layer 2: Mid teal (#127078) */}
        <motion.path
          d="M 492 0 C 445 145, 550 285, 488 455 C 432 605, 385 700, 428 800 L 600 800 L 600 0 Z"
          fill="#127078"
          filter="url(#paper-cut-shadow-v)"
          initial={reduce ? false : { opacity: 0.8, x: 18 }}
          animate={reduce ? { opacity: 1, x: 0 } : { opacity: 1, x: [0, -7, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.55, delay: 0.06, ease: MOTION_EASE },
                  x: { duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
                }
          }
        />

        {/* Layer 3: Luminous teal (#198B94) */}
        <motion.path
          d="M 526 0 C 492 150, 578 295, 528 465 C 484 615, 466 710, 498 800 L 600 800 L 600 0 Z"
          fill="#198B94"
          filter="url(#paper-cut-shadow-v)"
          initial={reduce ? false : { opacity: 0.85, x: 14 }}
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

        {/* Layer 4: Foreground cut-out matching the right form panel surface */}
        <path
          d="M 564 0 C 542 165, 602 315, 566 485 C 538 625, 536 720, 562 800 L 602 800 L 602 0 Z"
          fill="var(--c-card)"
          filter="url(#paper-cut-shadow-edge-v)"
        />
      </svg>

      {/* Mobile bottom-edge compact horizontal paper-cut waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 block h-full w-full lg:hidden"
      >
        <defs>
          <linearGradient id="teal-wave-mobile-base" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#07353A" />
            <stop offset="100%" stopColor="#083D42" />
          </linearGradient>
          <filter id="paper-cut-shadow-h" x="-5%" y="-20%" width="110%" height="140%">
            <feDropShadow dx="0" dy="-4" stdDeviation="5" floodColor="#041E21" floodOpacity="0.32" />
          </filter>
        </defs>

        <rect width="600" height="220" fill="url(#teal-wave-mobile-base)" />

        {/* Layer 1: #0D565D */}
        <motion.path
          d="M 0 156 C 140 128, 250 184, 400 150 C 485 132, 550 144, 600 154 L 600 220 L 0 220 Z"
          fill="#0D565D"
          filter="url(#paper-cut-shadow-h)"
          initial={reduce ? false : { opacity: 0.8, y: 6 }}
          animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, 3, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.45, ease: MOTION_EASE },
                  y: { duration: 12, repeat: Infinity, ease: 'easeInOut' },
                }
          }
        />

        {/* Layer 2: #127078 */}
        <motion.path
          d="M 0 174 C 155 152, 285 198, 435 168 C 510 154, 560 162, 600 172 L 600 220 L 0 220 Z"
          fill="#127078"
          filter="url(#paper-cut-shadow-h)"
          initial={reduce ? false : { opacity: 0.85, y: 8 }}
          animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, 2.5, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.5, delay: 0.06, ease: MOTION_EASE },
                  y: { duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
                }
          }
        />

        {/* Layer 3: #198B94 */}
        <path
          d="M 0 190 C 175 174, 305 208, 460 184 C 525 174, 568 180, 600 188 L 600 220 L 0 220 Z"
          fill="#198B94"
          filter="url(#paper-cut-shadow-h)"
        />

        {/* Layer 4: Foreground cut-out matching the form panel surface */}
        <path
          d="M 0 204 C 185 192, 325 218, 480 200 C 540 193, 576 198, 600 204 L 600 222 L 0 222 Z"
          fill="var(--c-card)"
        />
      </svg>
    </>
  );
}
