import type { ReactNode } from 'react';

export interface GlassCardProps {
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** Quiet raised surface card with hairline border (light & dark theme aware). */
export default function GlassCard({ title, description, className = '', children }: GlassCardProps) {
  return (
    <div
      className={`glass-card overflow-hidden rounded-3xl p-5 text-fg transition-colors ${className}`}
    >
      {title && <h3 className="text-[17px] font-medium leading-snug">{title}</h3>}
      {description && <p className="mt-1 text-sm text-fg2">{description}</p>}
      {children && <div className={title || description ? 'mt-4' : ''}>{children}</div>}
    </div>
  );
}
