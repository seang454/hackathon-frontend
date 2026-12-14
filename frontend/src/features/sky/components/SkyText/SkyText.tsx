import type { ReactNode } from 'react';
import type { Scene } from '../../lib/scene';
import s from './SkyText.module.css';

/** Words set straight on the sky: white on dark skies, dark on bright daytime ones. */
export function SkyText({ scene, className = '', label, children }: { scene: Scene; className?: string; label?: string; children: ReactNode }) {
  return (
    <section aria-label={label} className={`${s.text} ${className}`} data-weather={scene.weather} data-time={scene.time}>
      {children}
    </section>
  );
}
