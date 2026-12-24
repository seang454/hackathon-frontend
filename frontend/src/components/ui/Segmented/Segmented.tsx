'use client';
import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface Option<V extends string> {
  value: V;
  label: ReactNode;
}
interface Props<V extends string> {
  label: string;
  options: Option<V>[];
  value: V;
  onChange: (v: V) => void;
}

/** One choice from a few. The highlight glides and can be redirected half way. Arrow keys move the choice. */
export function Segmented<V extends string>({ label, options, value, onChange }: Props<V>) {
  const id = useId();
  const reduce = useReducedMotion();
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const i = (options.findIndex((o) => o.value === value) + dir + options.length) % options.length;
    onChange(options[i].value);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className="flex shrink-0 rounded-[14px] bg-well p-[3px]">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`relative min-h-11 flex-1 whitespace-nowrap rounded-[11px] px-3.5 text-[14px] font-medium leading-snug ${on ? 'text-on-accent' : 'text-fg'}`}
          >
            {on && (
              <motion.span layoutId={id} className="absolute inset-0 rounded-[11px] bg-accent" transition={reduce ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.35 }} />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
