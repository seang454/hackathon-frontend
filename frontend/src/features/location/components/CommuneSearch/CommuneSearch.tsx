'use client';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useCommuneSearch } from '@/hooks/useWeatherData';
import { IconPin, IconSearch } from '@/components/ui/Icons';

/** Accessible combobox: type a commune, district or province name in Khmer or English. */
export function CommuneSearch({ onPick }: { onPick: (code: string) => void }) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const search = useCommuneSearch(text);
  const results = search.query ? (search.data?.data ?? []) : [];
  const typing = text.trim() !== search.query;
  const showList = open && text.trim().length > 0;

  const choose = (code: string) => {
    onPick(code);
    setText('');
    setOpen(false);
    inputRef.current?.blur();
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      choose(results[active].code);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        {t.L('Search for a commune', 'ស្វែងរកឃុំ សង្កាត់')}
      </label>
      <IconSearch size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sky-200" />
      <input
        ref={inputRef}
        id={`${listId}-input`}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${results[active].code}` : undefined}
        autoComplete="off"
        value={text}
        placeholder={t.L('Search commune, e.g. Bavel', 'ស្វែងរកឃុំ សង្កាត់ ឧ. បវេល')}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKey}
        className="h-10 w-full rounded-full border border-white/15 bg-white/10 pl-10 pr-4 text-sm text-white placeholder:text-sky-200/80 focus:bg-white/15 focus:outline-none focus-visible:outline-sky-400"
      />
      <AnimatePresence>
        {showList && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-2xl border border-line bg-white py-1.5 text-ink shadow-[var(--shadow-pop)]"
          >
            {(typing || search.loading) && results.length === 0 ? (
              <li className="px-4 py-3 text-sm text-muted" role="status">{t.L('Searching…', 'កំពុងស្វែងរក…')}</li>
            ) : search.error ? (
              <li className="px-4 py-3 text-sm text-lv-red" role="alert">{t.L('Search is unavailable. Is the backend running?', 'មិនអាចស្វែងរកបានទេ។ តើ backend កំពុងដំណើរការទេ?')}</li>
            ) : results.length === 0 ? (
              <li className="px-4 py-3 text-sm text-muted" role="status">{t.L('No commune found. Try another spelling.', 'រកមិនឃើញឃុំ សង្កាត់ទេ។ សូមសាកអក្ខរាវិរុទ្ធផ្សេង។')}</li>
            ) : (
              results.map((c, i) => (
                <li
                  key={c.code}
                  id={`${listId}-${c.code}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(c.code)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-start gap-2.5 px-4 py-2 ${i === active ? 'bg-sky-50' : ''}`}
                >
                  <IconPin size={16} className="mt-1 shrink-0 text-blue-600" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{t.pick(c)}</span>
                    <span className="block truncate text-xs text-muted">
                      {t.pick(c.district)} · {t.pick(c.province)}
                    </span>
                  </span>
                </li>
              ))
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
