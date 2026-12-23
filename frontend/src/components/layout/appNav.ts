import type { ComponentType, SVGProps } from 'react';
import { IconBulb, IconChart, IconCreditCard, IconHome, IconInfo, IconMap, IconShield, IconSparkles, IconSprout, IconSun, IconWind } from '@/components/ui/Icons';
import type { Bilingual } from '@/types/domain';

interface AppNavItem {
  href: string;
  label: Bilingual;
  mobileLabel?: Bilingual;
  desktopOnly?: boolean;
  adminOnly?: boolean;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}

/** Main pages. Previous sky-first Home lives at /overview; Version 1 stays at /classic as a backup. */
export const APP_NAV: AppNavItem[] = [
  { href: '/', label: { en: 'Home', kh: 'ទំព័រដើម' }, icon: IconHome },
  { href: '/overview', label: { en: 'Overview', kh: 'ទិដ្ឋភាពទូទៅ' }, desktopOnly: true, icon: IconSun },
  { href: '/chat', label: { en: 'AI Chat', kh: 'ជំនួយការ AI' }, mobileLabel: { en: 'AI', kh: 'AI' }, icon: IconSparkles },
  { href: '/map', label: { en: 'Map', kh: 'ផែនទី' }, icon: IconMap },
  { href: '/radar', label: { en: 'Live Radar', kh: 'រ៉ាដាផ្ទាល់' }, mobileLabel: { en: 'Radar', kh: 'រ៉ាដា' }, desktopOnly: true, icon: IconWind },
  { href: '/analytics', label: { en: 'Analytics', kh: 'វិភាគទិន្នន័យ' }, desktopOnly: true, icon: IconChart },
  { href: '/advice', label: { en: 'Advice', kh: 'ដំបូន្មាន' }, icon: IconBulb },
  {
    href: '/crop-prediction',
    label: { en: 'Crop Prediction', kh: 'ការព្យាករណ៍ដំណាំ' },
    mobileLabel: { en: 'Yield', kh: 'ទិន្នផល' },
    icon: IconSprout,
  },
  { href: '/billing', label: { en: 'Plans & Billing', kh: 'គម្រោង និងទូទាត់' }, desktopOnly: true, icon: IconCreditCard },
  { href: '/admin', label: { en: 'Admin', kh: 'គ្រប់គ្រង' }, desktopOnly: true, adminOnly: true, icon: IconShield },
  { href: '/about', label: { en: 'Data', kh: 'ទិន្នន័យ' }, icon: IconInfo },
];
