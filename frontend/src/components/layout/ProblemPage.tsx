'use client';

import Link from 'next/link';
import { useLanguage } from '@/providers/LanguageProvider';

export function ProblemPage({ notFound = false, onRetry }: { notFound?: boolean; onRetry?: () => void }) {
  const { t } = useLanguage();
  return (
    <main className="grid min-h-svh place-items-center bg-[var(--c-page)] p-5">
      <div className="glass-card w-full max-w-md space-y-4 rounded-3xl p-6 text-center text-fg">
        <h1 className="text-[22px] font-semibold leading-snug">
          {notFound ? t.L('Page not found', 'រកមិនឃើញទំព័រនេះទេ') : t.L('Something went wrong', 'មានបញ្ហាកើតឡើង')}
        </h1>
        <p className="text-[15px] leading-relaxed text-fg2">
          {notFound
            ? t.L('This address does not exist, or the page has moved.', 'អាសយដ្ឋាននេះមិនមាន ឬទំព័រត្រូវបានផ្លាស់ទី។')
            : t.L('This page could not be shown. Please try again.', 'មិនអាចបង្ហាញទំព័រនេះបានទេ។ សូមសាកម្ដងទៀត។')}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && (
            <button type="button" onClick={onRetry} className="v2-press min-h-11 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent">
              {t.L('Try again', 'សាកម្ដងទៀត')}
            </button>
          )}
          <Link href="/" className="v2-press inline-flex min-h-11 items-center rounded-full border border-hair bg-surface px-5 text-[14px] font-medium text-fg">
            {t.L('Home', 'ទំព័រដើម')}
          </Link>
        </div>
      </div>
    </main>
  );
}
