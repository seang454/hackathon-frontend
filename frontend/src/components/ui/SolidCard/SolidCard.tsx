import type { ReactNode } from 'react';

/** Solid card. Version 2 uses glass only for bars, menus, sheets and map controls. */
export function SolidCard({ title, note, children, className = '' }: { title: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[22px] bg-surface p-4 text-fg shadow-[var(--c-shadow)] sm:p-5 ${className}`}>
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-[18px] font-semibold leading-relaxed">{title}</h2>
        {note && <p className="text-[13px] font-medium text-fg2">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Says plainly that something is missing, with a way to try again. */
export function MissingNote({ text, action, onRetry }: { text: string; action: string; onRetry: () => void }) {
  return (
    <div role="status" className="rounded-2xl bg-well p-4">
      <p className="text-[15px] leading-relaxed">{text}</p>
      <button type="button" onClick={onRetry} className="v2-press mt-2 min-h-11 rounded-xl bg-accent px-5 text-[15px] font-semibold text-on-accent">{action}</button>
    </div>
  );
}

export function LoadingLines({ label, lines = 3, height = 48 }: { label: string; lines?: number; height?: number }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} aria-hidden="true" className="mb-2.5 block rounded-xl bg-well motion-safe:animate-pulse" style={{ height }} />
      ))}
    </div>
  );
}
