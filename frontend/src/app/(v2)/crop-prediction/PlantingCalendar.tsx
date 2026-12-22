'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { IconCalendar, IconChevronRight } from '@/components/ui/Icons';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { toKhmerDigits } from '@/lib/i18n/translate';
import { useLanguage } from '@/providers/LanguageProvider';

const DAY = 86_400_000;
const iso = (date: Date) => date.toISOString().slice(0, 10);
const englishMonth = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' });
const khmerMonth = new Intl.DateTimeFormat('km-KH', { month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, month) => {
  const date = new Date(Date.UTC(2020, month, 1));
  return { value: String(month), en: englishMonth.format(date), kh: khmerMonth.format(date) };
});

function today() {
  const date = new Date();
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function shiftMonth(date: Date, offset: number) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + offset;
  const end = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), end)));
}

export function PlantingCalendar({ value, requiredError, triggerRef, onChange }: {
  value: string;
  requiredError: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onChange: (date: string) => void;
}) {
  const { t, lang } = useLanguage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const dayButton = useRef<HTMLButtonElement>(null);
  const focusDay = useRef(false);
  const [active, setActive] = useState<Date | null>(null);
  const [above, setAbove] = useState(false);
  const open = active !== null;
  const locale = lang === 'kh' ? 'km-KH-u-nu-khmr' : 'en-GB';
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options });
  const fullDate = format({ dateStyle: 'full' });
  const weekday = format({ weekday: 'short' });
  const longWeekday = format({ weekday: 'long' });
  const first = active ? new Date(Date.UTC(active.getUTCFullYear(), active.getUTCMonth(), 1)) : null;
  const start = first ? first.getTime() - first.getUTCDay() * DAY : 0;
  const currentDay = open ? iso(today()) : '';
  const [year, month, day] = value.split('-');
  const displayedDate = value ? t.digits(`${day}/${month}/${year.slice(-2)}`) : '';
  const displayedYear = active?.getUTCFullYear() ?? 2020;
  const firstYear = Math.min(1900, displayedYear);
  const lastYear = Math.max(2100, displayedYear);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setActive(null);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  useLayoutEffect(() => {
    if (!active || !focusDay.current) return;
    focusDay.current = false;
    dayButton.current?.focus({ preventScroll: true });
    const bounds = panel.current?.getBoundingClientRect();
    if (bounds && (bounds.bottom > window.innerHeight - 80 || bounds.top < 80)) {
      panel.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [active]);

  function close() {
    setActive(null);
    triggerRef.current?.focus({ preventScroll: true });
  }

  function toggle() {
    if (open) {
      close();
      return;
    }
    const bounds = triggerRef.current?.getBoundingClientRect();
    setAbove(Boolean(bounds && window.innerHeight - bounds.bottom < 400 && bounds.top >= 440));
    focusDay.current = true;
    setActive(value ? new Date(`${value}T00:00:00Z`) : today());
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const offsets: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -date.getUTCDay(), End: 6 - date.getUTCDay(),
    };
    let next: Date;
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      const direction = event.key === 'PageUp' ? -1 : 1;
      next = shiftMonth(date, direction * (event.shiftKey ? 12 : 1));
    } else if (Object.hasOwn(offsets, event.key)) {
      next = new Date(date.getTime() + offsets[event.key] * DAY);
    } else {
      return;
    }
    event.preventDefault();
    focusDay.current = true;
    setActive(next);
  }

  return (
    <div ref={root} className="relative" onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setActive(null);
    }} onKeyDown={(event) => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }}>
      <span id={`${id}-label`} className="block text-sm text-fg2">{t.L('Planting date', 'កាលបរិច្ឆេទដាំដុះ')}</span>
      <button ref={triggerRef} type="button" onClick={toggle}
        aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? `${id}-calendar` : undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-describedby={requiredError ? `${id}-error` : undefined}
        className={`mt-0.5 flex h-12 w-full items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-left hover:border-accent hover:bg-well ${open ? 'border-accent' : requiredError ? 'border-[var(--lvc-red)]' : 'border-hair'}`}>
        <span id={`${id}-value`} className={value ? 'text-fg' : 'text-fg2'}>
          {displayedDate || t.L('Choose a date', 'ជ្រើសរើសកាលបរិច្ឆេទ')}
        </span>
        <IconCalendar size={18} className="shrink-0 text-fg2" aria-hidden="true" />
      </button>
      {requiredError && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-[var(--lvc-red)]">
        {t.L('Choose a planting date to estimate yield.', 'ជ្រើសរើសកាលបរិច្ឆេទដាំដុះ ដើម្បីប៉ាន់ស្មានទិន្នផល។')}
      </p>}

      {active && first && (
        <div ref={panel} id={`${id}-calendar`} role="dialog" aria-labelledby={`${id}-month`}
          className={`absolute inset-x-0 z-30 scroll-m-24 rounded-[20px] border border-hair bg-surface p-2 text-fg shadow-[0_18px_48px_-12px_rgb(4_16_24/0.5)] sm:p-3 ${above ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
          <div className="mb-1 flex items-center justify-between gap-1">
            <button type="button" aria-label={t.L('Previous month', 'ខែមុន')} onClick={() => setActive(shiftMonth(active, -1))}
              className="grid h-10 w-8 shrink-0 place-items-center rounded-xl hover:bg-well sm:w-10">
              <IconChevronRight size={17} className="rotate-180" aria-hidden="true" />
            </button>
            <h3 id={`${id}-month`} aria-live="polite" className="sr-only">
              {format({ month: 'long', year: 'numeric' }).format(active)}
            </h3>
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(4.75rem,auto)] gap-1 sm:gap-2">
              <SearchSelect compact label={t.L('Month', 'ខែ')} placeholder={t.L('Month', 'ខែ')}
                options={months} value={String(active.getUTCMonth())}
                onChange={(month) => setActive(shiftMonth(active, Number(month) - active.getUTCMonth()))} />
              <SearchSelect compact label={t.L('Year', 'ឆ្នាំ')} placeholder={t.L('Year', 'ឆ្នាំ')}
                options={Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
                  const year = String(firstYear + index);
                  return { value: year, en: year, kh: toKhmerDigits(year) };
                })}
                value={String(displayedYear)}
                onChange={(year) => setActive(shiftMonth(active, (Number(year) - displayedYear) * 12))} />
            </div>
            <button type="button" aria-label={t.L('Next month', 'ខែបន្ទាប់')} onClick={() => setActive(shiftMonth(active, 1))}
              className="grid h-10 w-8 shrink-0 place-items-center rounded-xl hover:bg-well sm:w-10">
              <IconChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div role="grid" aria-labelledby={`${id}-month`}>
            <div role="row" className="grid grid-cols-7 text-center text-xs text-fg2">
              {Array.from({ length: 7 }, (_, index) => {
                const date = new Date(start + index * DAY);
                return <span key={index} role="columnheader" aria-label={longWeekday.format(date)} className="py-1">
                  {weekday.format(date)}
                </span>;
              })}
            </div>
            {Array.from({ length: 6 }, (_, week) => (
              <div key={week} role="row" className="grid grid-cols-7">
                {Array.from({ length: 7 }, (_, column) => {
                  const date = new Date(start + (week * 7 + column) * DAY);
                  const key = iso(date);
                  const focused = active.getTime() === date.getTime();
                  const selected = key === value;
                  const inMonth = date.getUTCMonth() === first.getUTCMonth();
                  return (
                    <div key={key} role="gridcell" aria-selected={selected}>
                      <button ref={focused ? dayButton : undefined} type="button" tabIndex={focused ? 0 : -1}
                        aria-label={fullDate.format(date)} aria-current={key === currentDay ? 'date' : undefined}
                        onKeyDown={(event) => navigate(event, date)} onClick={() => {
                          onChange(key);
                          close();
                        }}
                        className={`relative min-h-10 w-full rounded-xl text-sm focus-visible:z-10 ${selected
                          ? 'bg-accent font-semibold text-on-accent'
                          : `hover:bg-well ${inMonth ? 'text-fg' : 'text-fg2'} ${key === currentDay ? 'ring-1 ring-inset ring-accent' : ''}`}`}>
                        {t.digits(date.getUTCDate())}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {value && <div className="mt-2 flex justify-end border-t border-hair pt-1">
            <button type="button" className="min-h-10 rounded-xl px-3 text-sm font-medium text-accent hover:bg-well"
              onClick={() => { onChange(''); close(); }}>
              {t.L('Clear date', 'សម្អាតកាលបរិច្ឆេទ')}
            </button>
          </div>}
        </div>
      )}
    </div>
  );
}
