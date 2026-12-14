import type { ComponentType, SVGProps } from 'react';
import { IconBulb, IconHome, IconInfo, IconMap, IconTable } from '@/components/ui/Icons';
import type { Bilingual } from '@/types/domain';

interface AppNavItem {
  href: string;
  label: Bilingual;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}

/** Version 2 pages. Only Home is built: the others open the matching part of version 1 until they are approved. */
export const APP_NAV: AppNavItem[] = [
  { href: '/', label: { en: 'Home', kh: 'ទំព័រដើម' }, icon: IconHome },
  { href: '/classic#map', label: { en: 'Map', kh: 'ផែនទី' }, icon: IconMap },
  { href: '/classic#provinces', label: { en: 'Provinces', kh: 'ខេត្ត' }, icon: IconTable },
  { href: '/classic#advice', label: { en: 'Advice', kh: 'ដំបូន្មាន' }, icon: IconBulb },
  { href: '/classic#data', label: { en: 'Data', kh: 'ទិន្នន័យ' }, icon: IconInfo },
];
