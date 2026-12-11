'use client';
import { useLanguage } from '@/providers/LanguageProvider';
import { useScrollSpy } from '@/hooks/useScrollSpy';
import { NAV_ITEMS } from '../navigation';

/** Bottom tab bar on phones. */
export function MobileTabs() {
  const { t } = useLanguage();
  const items = NAV_ITEMS.filter((n) => n.mobile);
  const active = useScrollSpy(items.map((n) => n.id));
  return (
    <nav aria-label={t.L('Sections', 'ផ្នែក')} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ id, label, icon: Icon }) => {
          const on = active === id;
          return (
            <li key={id}>
              <a href={`#${id}`} aria-current={on ? 'location' : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? 'text-blue-600' : 'text-muted'}`}>
                <Icon size={20} />
                <span className="max-w-full truncate px-1">{t.pick(label)}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
