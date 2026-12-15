'use client';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { IconCheck, IconChevron, IconSearch } from '@/components/ui/Icons';
import type { Bilingual } from '@/types/domain';

export interface SearchOption extends Bilingual {
  value: string;
  /** Short mark after the name, such as "*" for an approximate place. */
  mark?: string;
}

interface Props {
  label: string;
  searchLabel: string;
  options: SearchOption[];
  value: string;
  disabled?: boolean;
  /** Shown while the chosen name is not known yet. */
  placeholder: string;
  onChange: (value: string) => void;
}

/** Spaces and invisible joiners never decide whether a name matches. */
const clean = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\s​-‍⁠]+/g, '');

const GAP = 8;
const EDGE = 10;
const ROOMY = 280;
const CRAMPED = 220;

type Place = { style: CSSProperties; origin: 'top' | 'bottom' };

/** Where the panel fits in the part of the screen the phone keyboard leaves free. */
function placeFor(field: DOMRect): Place {
  // Older browsers have no popover layer: open in the normal flow, where the sheet can scroll to it.
  if (!('showPopover' in HTMLElement.prototype)) return { origin: 'top', style: { position: 'static', width: '100%', marginTop: GAP } };
  const vv = window.visualViewport;
  const top = vv?.offsetTop ?? 0;
  const height = vv?.height ?? window.innerHeight;
  const below = top + height - field.bottom - GAP - EDGE;
  const above = field.top - top - GAP - EDGE;
  const base = { left: field.left, right: 'auto', top: 'auto', bottom: 'auto', width: field.width };
  // The keyboard can push the field out of sight. Then, or when space is tight, use all the space that is left.
  const hidden = field.bottom > top + height || field.top < top;
  if (hidden || Math.max(below, above) < CRAMPED) return { origin: 'top', style: { ...base, top: top + EDGE, maxHeight: height - EDGE * 2 } };
  if (below >= ROOMY || below >= above) return { origin: 'top', style: { ...base, top: field.bottom + GAP, maxHeight: below } };
  return { origin: 'bottom', style: { ...base, bottom: window.innerHeight - field.top + GAP, maxHeight: above } };
}

/** A field that opens a searchable list. The list uses the popover layer, so a scrolling sheet cannot cut it off. */
export function SearchSelect({ label, searchLabel, options, value, disabled = false, placeholder, onChange }: Props) {
  const { t } = useLanguage();
  const reduce = useReducedMotion();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState<Place | null>(null);

  const current = options.find((o) => o.value === value);
  const shown = useMemo(() => {
    const q = clean(text);
    if (!q) return options;
    const starts = (o: SearchOption) => clean(o.kh).startsWith(q) || clean(o.en).startsWith(q);
    const has = (o: SearchOption) => clean(o.kh).includes(q) || clean(o.en).includes(q);
    return [...options.filter(starts), ...options.filter((o) => !starts(o) && has(o))];
  }, [options, text]);

  const show = () => {
    if (disabled || !field.current) return;
    setText('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setPlace(placeFor(field.current.getBoundingClientRect()));
    setOpen(true);
  };
  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) field.current?.focus({ preventScroll: true });
  }, []);
  const choose = (o: SearchOption) => {
    close();
    if (o.value !== value) onChange(o.value);
  };

  // Enter the popover layer, show the chosen row, and follow the field while the sheet scrolls or the keyboard opens.
  useLayoutEffect(() => {
    if (!open) return;
    const el = panel.current;
    if (el && typeof el.showPopover === 'function' && !el.matches(':popover-open')) el.showPopover();
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'center' });
    if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
    else el?.focus({ preventScroll: true });

    const follow = (e?: Event) => {
      if (e && el?.contains(e.target as Node)) return; // the list's own scrolling
      if (field.current) setPlace(placeFor(field.current.getBoundingClientRect()));
    };
    const resized = () => follow();
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener('scroll', follow, true);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', resized);
    window.visualViewport?.addEventListener('resize', resized);
    window.visualViewport?.addEventListener('scroll', resized);
    return () => {
      document.removeEventListener('scroll', follow, true);
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('resize', resized);
      window.visualViewport?.removeEventListener('resize', resized);
      window.visualViewport?.removeEventListener('scroll', resized);
    };
  }, [open, close]);

  const move = (to: number) => {
    const i = Math.max(0, Math.min(shown.length - 1, to));
    setActive(i);
    (list.current?.children[i] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const step: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: shown.length - 1 };
    if (e.key in step) {
      e.preventDefault();
      move(step[e.key]);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (shown[active]) choose(shown[active]);
    } else if (e.key === 'Escape') {
      // Closes the list only. Escape again closes the sheet.
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') close();
  };

  // A new list (another province) starts closed and clean.
  useEffect(() => setActive(0), [text]);

  return (
    <div ref={root}>
      <span id={`${id}-label`} className="block text-[14px] text-fg2">{label}</span>
      <button
        ref={field}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-disabled={disabled}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            show();
          }
        }}
        className={`mt-0.5 flex h-12 w-full items-center gap-2 rounded-xl border bg-surface px-3 text-left text-[16px] text-fg ${open ? 'border-accent' : 'border-hair'} ${disabled ? 'opacity-60' : ''}`}
      >
        <span id={`${id}-value`} className="min-w-0 flex-1 truncate leading-normal">{current ? `${t.pick(current)}${current.mark ? ` ${current.mark}` : ''}` : placeholder}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.3 }} className="shrink-0 text-fg2">
          <IconChevron size={18} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && place && (
          <motion.div
            ref={panel}
            popover="manual"
            tabIndex={-1}
            onKeyDown={onKey}
            initial={{ opacity: 0, scale: reduce ? 1 : 0.96, y: reduce ? 0 : place.origin === 'top' ? -8 : 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: reduce ? 1 : 0.98, y: 0, pointerEvents: 'none' }}
            transition={reduce ? { duration: 0.12 } : { type: 'spring', bounce: 0, duration: 0.28 }}
            style={{ position: 'fixed', margin: 0, ...place.style, transformOrigin: place.origin }}
            className="z-50 flex flex-col overflow-hidden rounded-[20px] border border-hair bg-surface p-2 text-fg shadow-[0_18px_48px_-12px_rgb(4_16_24/0.5)] outline-none"
          >
            <div className="relative shrink-0">
              <IconSearch size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg2" />
              <input
                ref={input}
                role="combobox"
                aria-label={searchLabel}
                aria-expanded
                aria-controls={`${id}-list`}
                aria-autocomplete="list"
                aria-activedescendant={shown[active] ? `${id}-${shown[active].value}` : undefined}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                value={text}
                placeholder={searchLabel}
                onChange={(e) => {
                  setText(e.target.value);
                  list.current?.scrollTo({ top: 0 });
                }}
                style={{ outline: 'none' }} // has its own focus ring
                className="h-12 w-full rounded-[14px] border border-fg2/60 bg-surface pl-11 pr-3 text-[16px] text-fg outline-none placeholder:text-fg2 focus:border-accent focus:ring-[3px] focus:ring-accent/25"
              />
            </div>
            <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="mt-2 max-h-[300px] min-h-0 space-y-1 overflow-y-auto overscroll-contain">
              {shown.map((o, i) => {
                const on = o.value === value;
                return (
                  <li
                    key={o.value}
                    id={`${id}-${o.value}`}
                    role="option"
                    aria-selected={on}
                    onClick={() => choose(o)}
                    onPointerMove={() => i !== active && setActive(i)}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border px-3.5 py-2 text-[16px] leading-normal ${
                      on ? 'border-fg2/35 bg-accent/12 font-semibold' : i === active ? 'border-transparent bg-well' : 'border-transparent'
                    } ${on && i === active ? 'bg-accent/20' : ''}`}
                  >
                    <span className="min-w-0 flex-1">{t.pick(o)}{o.mark && ` ${o.mark}`}</span>
                    {on && <IconCheck size={20} className="shrink-0 text-accent" />}
                  </li>
                );
              })}
            </ul>
            {shown.length === 0 && (
              <p role="status" className="px-3.5 py-3 text-[15px] leading-relaxed">{t.L('No result. Try another spelling.', 'រកមិនឃើញទេ។ សូមសាកអក្ខរាវិរុទ្ធផ្សេង។')}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
