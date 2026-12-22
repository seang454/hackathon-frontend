import type { ComponentType, SVGProps } from 'react';
import { IconBulb, IconHome, IconInfo, IconMap, IconSprout, IconTable } from '@/components/ui/Icons';
import type { Bilingual } from '@/types/domain';

interface AppNavItem {
  href: string;
  label: Bilingual;
  mobileLabel?: Bilingual;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}

/** Version 2 pages. Version 1 stays at /classic as a backup. */
export const APP_NAV: AppNavItem[] = [
  { href: '/', label: { en: 'Home', kh: 'ទំព័រដើម' }, icon: IconHome },
  { href: '/map', label: { en: 'Map', kh: 'ផែនទី' }, icon: IconMap },
  { href: '/provinces', label: { en: 'Provinces', kh: 'ខេត្ត' }, icon: IconTable },
  { href: '/advice', label: { en: 'Advice', kh: 'ដំបូន្មាន' }, icon: IconBulb },
  {
    href: '/crop-prediction',
    label: { en: 'Crop Prediction', kh: 'ការព្យាករណ៍ដំណាំ' },
    mobileLabel: { en: 'Crops', kh: 'ដំណាំ' },
    icon: IconSprout,
  },
  { href: '/about', label: { en: 'Data', kh: 'ទិន្នន័យ' }, icon: IconInfo },
];
