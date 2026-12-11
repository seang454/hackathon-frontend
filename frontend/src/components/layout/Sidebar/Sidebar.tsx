'use client';
import { motion } from 'motion/react';
import { useLanguage } from '@/providers/LanguageProvider';
import { useScrollSpy } from '@/hooks/useScrollSpy';
import { NAV_ITEMS } from '../navigation';

const IDS = NAV_ITEMS.map((n) => n.id);

/** Desktop section navigation with an animated active marker. */
export function Sidebar() {
  const { t } = useLanguage();
  const active = useScrollSpy(IDS);
  return (
    <nav aria-label={t.L('Sections', 'ផ្នែក')} className="sticky top-[136px] hidden h-fit w-56 shrink-0 xl:block">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const on = active === id;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={on ? 'location' : undefined}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  on ? 'text-navy-900' : 'text-muted hover:bg-white hover:text-navy-900'
                }`}
              >
                {on && (
                  <motion.span layoutId="side-active" className="absolute inset-0 -z-10 rounded-xl bg-white shadow-[var(--shadow-card)]" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                )}
                <Icon size={19} className={on ? 'text-blue-600' : ''} />
                {t.pick(label)}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
