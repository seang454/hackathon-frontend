'use client';
import { motion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Lang } from '@/types/domain';

const OPTIONS: { value: Lang; label: string; aria: string }[] = [
  { value: 'kh', label: 'ខ្មែរ', aria: 'ភាសាខ្មែរ' },
  { value: 'en', label: 'EN', aria: 'English' },
];

/** Segmented Khmer / English switch with a sliding highlight. */
export function LanguageToggle({ onDark = false }: { onDark?: boolean }) {
  const { lang, setLang } = useLanguage();
  return (
    <div role="radiogroup" aria-label="Language · ភាសា" className={`relative flex rounded-full p-1 ${onDark ? 'bg-white/10' : 'bg-sky-50'}`}>
      {OPTIONS.map((o) => {
        const on = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.aria}
            onClick={() => setLang(o.value)}
            className={`relative z-10 min-w-12 rounded-full px-3 py-1 text-sm font-semibold transition-colors ${
              on ? (onDark ? 'text-navy-900' : 'text-white') : onDark ? 'text-white/80 hover:text-white' : 'text-navy-700 hover:text-navy-900'
            }`}
          >
            {on && (
              <motion.span
                layoutId={`lang-pill-${onDark ? 'd' : 'l'}`}
                className={`absolute inset-0 -z-10 rounded-full ${onDark ? 'bg-white' : 'bg-navy-900'}`}
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
