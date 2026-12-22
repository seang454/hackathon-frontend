'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { IconUser } from '@/components/ui/Icons';
import { LanguageToggle } from '../LanguageToggle';

/** Top bar: brand, search slot, language switch and sign in. */
export function Navbar({ search, status }: { search: ReactNode; status?: ReactNode }) {
  const { t } = useLanguage();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900 text-white">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
        <a href="#overview" className="flex shrink-0 items-center gap-2.5" aria-label={t.L('Weather Forecast Cambodia, home', 'ព្យាករណ៍អាកាសធាតុកម្ពុជា ទំព័រដើម')}>
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <rect width="34" height="34" rx="10" fill="#1d5fa6" />
            <circle cx="13" cy="13" r="5" fill="#fcd34d" />
            <path d="M10 25h13a4.5 4.5 0 00.4-9A6.5 6.5 0 0011 17.5 3.8 3.8 0 0010 25z" fill="#fff" />
          </svg>
          <span className="hidden leading-tight sm:block">
            <span className="block text-[15px] font-semibold">{t.L('Weather Forecast Cambodia', 'ព្យាករណ៍អាកាសធាតុកម្ពុជា')}</span>
            <span className="block text-xs text-sky-200">{t.L('Commune-level warnings', 'ការព្រមានតាមឃុំ សង្កាត់')}</span>
          </span>
        </a>

        <div className="mx-auto w-full max-w-md min-w-0 flex-1">{search}</div>

        <div className="flex shrink-0 items-center gap-2">
          {status}
          <div className="hidden md:block">
            <LanguageToggle onDark />
          </div>
          <Link href="/sign-in" aria-label={t.L('Sign in', 'ចូលគណនី')} className="flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1.5 text-sm font-semibold hover:bg-white/10">
            <IconUser size={16} />
            <span className="hidden sm:inline">{t.L('Sign in', 'ចូលគណនី')}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
