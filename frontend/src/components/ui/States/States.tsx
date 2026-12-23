'use client';
import type { ReactNode } from 'react';
import { useLanguage } from '@/providers/LanguageProvider';
import { ApiError } from '@/lib/api/client';

/** Grey shimmer placeholder while data loads. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-lg bg-land motion-reduce:animate-none ${className}`} />;
}

export function LoadingBlock({ lines = 3, label }: { lines?: number; label?: string }) {
  const { t } = useLanguage();
  return (
    <div role="status" aria-live="polite" className="space-y-2.5">
      <span className="sr-only">{label ?? t.L('Loading…', 'កំពុងផ្ទុក…')}</span>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Error with a plain explanation and a Retry button. */
export function ErrorState({ error, onRetry, compact = false }: { error: Error; onRetry?: () => void; compact?: boolean }) {
  const { t } = useLanguage();
  const offline = error instanceof ApiError && (error.kind === 'network' || error.kind === 'timeout');
  return (
    <div role="alert" className={`flex flex-wrap items-center gap-3 rounded-xl border border-lv-red/25 bg-tint-red text-sm ${compact ? 'p-3' : 'p-4'}`}>
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-lv-red font-bold text-white">!</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-[#8c1323]">
          {offline ? t.L('Cannot reach the data service', 'មិនអាចភ្ជាប់ទៅសេវាទិន្នន័យបានទេ') : t.L('Something went wrong', 'មានបញ្ហាមួយបានកើតឡើង')}
        </p>
        <p className="text-[#8c1323]/80">
          {offline ? t.L('Could not reach the live weather backend. Please try again.', 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេអាកាសធាតុផ្ទាល់បានទេ។ សូមព្យាយាមម្ដងទៀត។') : error.message}
        </p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded-lg bg-white px-3 py-1.5 font-semibold text-[#8c1323] shadow-sm hover:bg-white/80">
          {t.L('Retry', 'ព្យាយាមម្ដងទៀត')}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
      {icon}
      {children}
    </div>
  );
}

/** Small label that says where numbers come from. */
export function SourceTag({ kind, onDark = false }: { kind: 'sample' | 'snapshot' | 'drill' | 'preview'; onDark?: boolean }) {
  const { t } = useLanguage();
  const text = {
    sample: t.L('LIVE FORECAST', 'ព្យាករណ៍ផ្ទាល់'),
    snapshot: t.L('LIVE DATAEF', 'ទិន្នន័យផ្ទាល់'),
    drill: t.L('DRILL', 'សមយុទ្ធ'),
    preview: t.L('PREVIEW ONLY', 'មើលជាមុនប៉ុណ្ណោះ'),
  }[kind];
  const style =
    kind === 'drill'
      ? 'bg-lv-red text-white'
      : onDark
        ? 'bg-white/15 text-white ring-1 ring-white/30'
        : kind === 'snapshot'
          ? 'bg-sky-50 text-blue-600 ring-1 ring-sky-200'
          : 'bg-[#f3efe7] text-muted ring-1 ring-line';
  return <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold tracking-wide ${style}`}>{text}</span>;
}
