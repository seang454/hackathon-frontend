'use client';

import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { DURATION_TAB_PILL, MOTION_EASE } from './tokens';

export interface SlidingTabOption<V extends string> {
  value: V;
  label: ReactNode;
}

interface SlidingPillTabsProps<V extends string> {
  label: string;
  options: SlidingTabOption<V>[];
  value: V;
  onChange: (value: V) => void;
  variant?: 'accent' | 'surface';
  className?: string;
}

/** Shared layoutId pill indicator for segmented controls and tabs. */
export function SlidingPillTabs<V extends string>({
  label,
  options,
  value,
  onChange,
  variant = 'accent',
  className = '',
}: SlidingPillTabsProps<V>) {
  const id = useId();
  const reduce = useReducedMotion();

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!options.length || (!dir && e.key !== 'Home' && e.key !== 'End')) return;
    e.preventDefault();
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : (options.findIndex((o) => o.value === value) + dir + options.length) % options.length;
    onChange(options[i].value);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };

  const activeTextClass = variant === 'surface' ? 'text-accent' : 'text-on-accent';
  const inactiveTextClass = variant === 'surface' ? 'text-fg2 hover:text-fg' : 'text-fg hover:text-accent';
  const pillClass =
    variant === 'surface'
      ? 'bg-surface shadow-[0_1px_3px_rgb(16_34_44/0.12)] ring-1 ring-hair/60'
      : 'bg-accent';

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={`flex min-w-0 rounded-full bg-well p-1 ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`v2-press relative min-h-11 min-w-0 flex-1 whitespace-normal [overflow-wrap:anywhere] rounded-full px-1 sm:px-2 text-[14px] font-medium leading-relaxed transition-colors ${
              active ? activeTextClass : inactiveTextClass
            }`}
          >
            {active && (
              <motion.span
                layoutId={id}
                className={`absolute inset-0 rounded-full ${pillClass}`}
                transition={reduce ? { duration: 0 } : { duration: DURATION_TAB_PILL, ease: MOTION_EASE }}
              />
            )}
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
