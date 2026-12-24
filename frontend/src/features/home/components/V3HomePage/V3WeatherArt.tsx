'use client';
import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { DayIcon } from '@/lib/domain/condition';

const MATRIX_CSS =
  'matrix(0.9902681112289429, 0.13917312026023865, -0.13917312026023865, 0.9902681112289429, 0, 0)';
const DROP_TRANSFORM =
  'var(--motion-layout-transform, translate(0px)) var(--motion-design-transform-inverse, matrix(0.990268, -0.139173, 0.139173, 0.990268, 0, 0)) translate(0px, calc(var(--motion-translate-y, 0) * 1px)) var(--motion-design-transform, matrix(0.990268, 0.139173, -0.139173, 0.990268, 0, 0))';

const RAIN_DROPS = [
  {
    left: 26.75,
    height: 9,
    wrapW: 3.629,
    wrapH: 9.246,
    initY: 0,
    initOpacity: 0,
    y: [0, 26, 26, 0, 26, 26, 0, 26, 26, 0, 26, 26, 0],
    yTimes: [0, 0.225, 0.2499, 0.25, 0.475, 0.4999, 0.5, 0.725, 0.7499, 0.75, 0.975, 0.9999, 1],
    opacity: [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
    opacityTimes: [0, 0.0375, 0.175, 0.225, 0.25, 0.2875, 0.425, 0.475, 0.5, 0.5375, 0.675, 0.725, 0.75, 0.7875, 0.925, 0.975, 1],
  },
  {
    left: 48.47,
    height: 11,
    wrapW: 3.908,
    wrapH: 11.227,
    initY: 14.444,
    initOpacity: 1,
    y: [14.444, 26, 26, 0, 26, 26, 0, 26, 26, 0, 26, 26, 0, 14.444],
    yTimes: [0, 0.1, 0.1249, 0.125, 0.35, 0.3749, 0.375, 0.6, 0.6249, 0.625, 0.85, 0.8749, 0.875, 1],
    opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
    opacityTimes: [0, 0.05, 0.1, 0.125, 0.1625, 0.3, 0.35, 0.375, 0.4125, 0.55, 0.6, 0.625, 0.6625, 0.8, 0.85, 0.875, 0.9125, 1],
  },
  {
    left: 70.75,
    height: 9,
    wrapW: 3.629,
    wrapH: 9.246,
    initY: 21.667,
    initOpacity: 0.75,
    y: [21.667, 26, 26, 0, 26, 26, 0, 26, 26, 0, 26, 26, 0, 21.667],
    yTimes: [0, 0.0375, 0.0624, 0.0625, 0.2875, 0.3124, 0.3125, 0.5375, 0.5624, 0.5625, 0.7875, 0.8124, 0.8125, 1],
    opacity: [0.75, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0.75],
    opacityTimes: [0, 0.0375, 0.0625, 0.1, 0.2375, 0.2875, 0.3125, 0.35, 0.4875, 0.5375, 0.5625, 0.6, 0.7375, 0.7875, 0.8125, 0.85, 0.9875, 1],
  },
  {
    left: 90.61,
    height: 10,
    wrapW: 3.768,
    wrapH: 10.237,
    initY: 7.222,
    initOpacity: 1,
    y: [7.222, 26, 26, 0, 26, 26, 0, 26, 26, 0, 26, 26, 0, 7.222],
    yTimes: [0, 0.1625, 0.1874, 0.1875, 0.4125, 0.4374, 0.4375, 0.6625, 0.6874, 0.6875, 0.9125, 0.9374, 0.9375, 1],
    opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
    opacityTimes: [0, 0.1125, 0.1625, 0.1875, 0.225, 0.3625, 0.4125, 0.4375, 0.475, 0.6125, 0.6625, 0.6875, 0.725, 0.8625, 0.9125, 0.9375, 0.975, 1],
  },
] as const;

/** Glossy V3 hero weather illustration with subtle looping motion from Figma (supports day & night). */
export function V3WeatherArt({ icon, isNight = false }: { icon: DayIcon; isNight?: boolean }) {
  const reduce = useReducedMotion();
  const showCelestial = icon === 'sun' || icon === 'hot' || icon === 'cloud' || icon === 'showers';
  const showCloud = icon !== 'sun' && icon !== 'hot';
  const showRain = icon === 'showers' || icon === 'rain' || icon === 'storm';

  return (
    <div className="relative h-[122px] w-[124px] shrink-0 select-none" aria-hidden="true">
      {showCelestial && !isNight && (
        <>
          <motion.div
            className="absolute size-[78px]"
            style={{
              left: showCloud ? 46 : 23,
              top: showCloud ? -4 : 14,
            }}
            initial={{ opacity: 0.85 }}
            animate={reduce ? { opacity: 0.92 } : { opacity: [0.85, 1, 0.85] }}
            transition={{ opacity: { duration: 4, times: [0, 0.5, 1], ease: 'easeInOut', repeat: Infinity } }}
          >
            <div className="absolute inset-[-17.95%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" className="block size-full max-w-none" src="/weather-v3/sun-glow.svg" />
            </div>
          </motion.div>
          <div
            className="absolute size-[60px]"
            style={{
              left: showCloud ? 56 : 32,
              top: showCloud ? 4 : 23,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" className="block size-full max-w-none" src="/weather-v3/sun.svg" />
          </div>
        </>
      )}

      {showCelestial && isNight && (
        <motion.div
          className="absolute size-[62px]"
          style={{
            left: showCloud ? 54 : 31,
            top: showCloud ? 4 : 22,
          }}
          initial={{ opacity: 0.88 }}
          animate={reduce ? { opacity: 0.95 } : { opacity: [0.88, 1, 0.88] }}
          transition={{ opacity: { duration: 4.5, times: [0, 0.5, 1], ease: 'easeInOut', repeat: Infinity } }}
        >
          <svg viewBox="0 0 64 64" className="size-full drop-shadow-[0_4px_14px_rgba(147,197,253,0.45)]">
            <defs>
              <radialGradient id="v3-moon-grad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="65%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#eab308" />
              </radialGradient>
            </defs>
            <path
              d="M36.5 11.2A20.5 20.5 0 1 0 52.8 43.5 16.5 16.5 0 0 1 36.5 11.2Z"
              fill="url(#v3-moon-grad)"
            />
            <circle cx="48" cy="16" r="1.8" fill="#fef9c3" opacity="0.9" />
            <circle cx="55" cy="24" r="1.2" fill="#e0f2fe" opacity="0.85" />
          </svg>
        </motion.div>
      )}

      {showRain && (
        <div className="absolute left-0 top-0 h-[122px] w-[124px]">
          {RAIN_DROPS.map((drop, i) => (
            <div
              key={i}
              className="absolute top-[80px] flex items-center justify-center"
              style={{ left: drop.left, width: drop.wrapW, height: drop.wrapH }}
            >
              <div className="flex-none" style={{ transform: MATRIX_CSS }}>
                <motion.div
                  className="relative w-[2.4px] rounded-[1.2px] bg-gradient-to-b from-[#cfe4fa33] to-[#3f86d1]"
                  style={{
                    height: drop.height,
                    transformOrigin: '0 0',
                    transform: DROP_TRANSFORM,
                    ['--motion-design-transform' as string]: 'initial',
                    ['--motion-design-transform-inverse' as string]: 'initial',
                    ['--motion-layout-transform' as string]: 'translate(0px)',
                  } as CSSProperties}
                  initial={{ '--motion-translate-y': drop.initY, opacity: reduce ? 0.85 : drop.initOpacity }}
                  animate={
                    reduce
                      ? { opacity: 0.85 }
                      : {
                          '--motion-translate-y': [...drop.y],
                          opacity: [...drop.opacity],
                        }
                  }
                  transition={{
                    '--motion-translate-y': { duration: 4, times: [...drop.yTimes], ease: 'linear', repeat: Infinity },
                    opacity: { duration: 4, times: [...drop.opacityTimes], ease: 'linear', repeat: Infinity },
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {showCloud && (
        <motion.div
          className="absolute left-[6px] top-[28px] h-[64px] w-[100px]"
          style={{
            transformOrigin: '50% 50%',
            ['--motion-layout-transform' as string]: 'translate(0px)',
          } as CSSProperties}
          transformTemplate={(_, generated) => `var(--motion-layout-transform, translate(0px)) ${generated === 'none' ? '' : generated}`}
          initial={{ y: 0 }}
          animate={reduce ? { y: 0 } : { y: [0, -4, 0] }}
          transition={{ duration: 4, times: [0, 0.5, 1], ease: 'easeInOut', repeat: Infinity }}
        >
          <div className="absolute inset-[-9.38%_-14%_-34.38%_-14%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" className="block size-full max-w-none" src="/weather-v3/cloud.svg" />
          </div>
        </motion.div>
      )}
    </div>
  );
}
