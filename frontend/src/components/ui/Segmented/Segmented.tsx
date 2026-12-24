'use client';
import type { ReactNode } from 'react';
import { SlidingPillTabs } from '@/components/motion';

interface Option<V extends string> {
  value: V;
  label: ReactNode;
}
interface Props<V extends string> {
  label: string;
  options: Option<V>[];
  value: V;
  onChange: (v: V) => void;
}

/** One choice from a few, powered by the shared SlidingPillTabs motion primitive. */
export function Segmented<V extends string>({ label, options, value, onChange }: Props<V>) {
  return <SlidingPillTabs label={label} options={options} value={value} onChange={onChange} />;
}
