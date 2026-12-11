'use client';
import type { ReactNode } from 'react';
import { Reveal } from '../Reveal';

/** White card with the classic header (icon, title, subtitle, optional right-hand action). */
export function Card({
  id, title, subtitle, icon, action, children, className = '', delay = 0,
}: {
  id?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className={`h-full ${className}`}>
      <section
        id={id}
        aria-labelledby={id && title ? `${id}-title` : undefined}
        className="h-full rounded-[var(--radius-card)] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        {title && (
          <header className="mb-4 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              {icon && <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-blue-600">{icon}</span>}
              <div className="min-w-0">
                <h2 id={id ? `${id}-title` : undefined} className="text-lg font-semibold leading-snug text-navy-900">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
              </div>
            </div>
            {action}
          </header>
        )}
        {children}
      </section>
    </Reveal>
  );
}
