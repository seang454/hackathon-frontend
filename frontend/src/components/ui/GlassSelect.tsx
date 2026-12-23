'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { IconCheck, IconChevron } from '@/components/ui/Icons';

export interface GlassSelectOption {
  value: string;
  label: string;
}

interface GlassSelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  options: GlassSelectOption[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  up?: boolean;
}

/** Custom frosted-glass dropdown replacing native OS <select> menus consistently across the app. */
export function GlassSelect({
  name,
  value,
  defaultValue,
  onChange,
  options,
  ariaLabel,
  placeholder,
  className = '',
  compact = false,
  up = false,
}: GlassSelectProps) {
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? '');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const currentValue = value !== undefined ? value : internal;
  const selected = options.find((o) => o.value === currentValue);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function pick(nextVal: string) {
    if (value === undefined) setInternal(nextVal);
    onChange?.(nextVal);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={currentValue} />}
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className={`v2-press flex w-full items-center justify-between gap-2 rounded-xl border border-hair bg-well text-left text-fg transition-colors hover:bg-surface/90 focus:border-accent ${
          compact ? 'min-h-9 px-3 text-[13px] font-medium' : 'min-h-11 px-3.5 text-[14.5px] font-medium'
        }`}
      >
        <span className="truncate">{selected?.label ?? placeholder ?? ''}</span>
        <IconChevron
          size={compact ? 15 : 17}
          className={`shrink-0 text-fg2 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`v2-glass no-scrollbar absolute left-0 z-50 max-h-64 w-full min-w-[180px] overflow-y-auto rounded-2xl p-1.5 shadow-xl ${
            up ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {options.map((opt) => {
            const active = opt.value === currentValue;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => pick(opt.value)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors ${
                    active
                      ? 'bg-accent text-on-accent font-semibold'
                      : 'text-fg hover:bg-well'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <IconCheck size={14} className="shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
