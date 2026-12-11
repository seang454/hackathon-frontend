import type { Level } from '@/types/domain';
import { LEVELS } from '@/lib/domain/levels';

/** Each level has its own shape so it reads without colour: circle ✓, triangle !, diamond !, octagon ×. */
export function LevelIcon({ level, size = 18, className }: { level: Level; size?: number; className?: string }) {
  const { color, ink } = LEVELS[level];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {level === 'green' && (
        <>
          <circle cx="12" cy="12" r="11" fill={color} />
          <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {level === 'yellow' && (
        <>
          <path d="M12 1.8L23 21.5H1z" fill={color} strokeLinejoin="round" />
          <path d="M12 9v5.5" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12" cy="18" r="1.4" fill={ink} />
        </>
      )}
      {level === 'orange' && (
        <>
          <path d="M12 1l11 11-11 11L1 12z" fill={color} />
          <path d="M12 7v6" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12" cy="16.6" r="1.4" fill={ink} />
        </>
      )}
      {level === 'red' && (
        <>
          <path d="M7.4 1h9.2L23 7.4v9.2L16.6 23H7.4L1 16.6V7.4z" fill={color} />
          <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
