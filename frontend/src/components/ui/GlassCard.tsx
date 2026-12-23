import type { ReactNode } from 'react';

export interface GlassCardProps {
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** Reusable thin frosted glass card with luminous top highlight (light & dark theme aware). */
export default function GlassCard({ title, description, className = '', children }: GlassCardProps) {
  return (
    <div
      className={`glass-card overflow-hidden rounded-[26px] p-5 text-fg transition-colors ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
      />
      {title && <h3 className="text-lg font-semibold leading-snug">{title}</h3>}
      {description && <p className="mt-1 text-sm text-fg2">{description}</p>}
      {children && <div className={title || description ? 'mt-4' : ''}>{children}</div>}
    </div>
  );
}
