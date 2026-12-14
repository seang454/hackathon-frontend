'use client';
import type { ReactNode } from 'react';
import { SkyText } from '@/features/sky';
import { useWeather } from '@/providers/WeatherProvider';
import s from './PageHeader.module.css';

/** Title of an inner page, on a shorter strip of the same sky. */
export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
  const { scene } = useWeather();
  return (
    <SkyText scene={scene} className={s.header}>
      <h1 className="text-[28px] font-semibold leading-[1.45] tracking-[-0.01em] lg:text-[38px]">{title}</h1>
      <p className="max-w-[46ch] text-[15px] font-medium leading-relaxed lg:text-[17px]">{children}</p>
    </SkyText>
  );
}
