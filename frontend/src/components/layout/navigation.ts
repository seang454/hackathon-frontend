import type { ComponentType, SVGProps } from 'react';
import { IconBulb, IconCalendar, IconHome, IconMap, IconSend, IconShield, IconTable } from '@/components/ui/Icons';
import type { Bilingual } from '@/types/domain';

export interface NavItem {
  id: string;
  label: Bilingual;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
  mobile?: boolean;
}

/** Page sections, in order. Used by the sidebar, the mobile tab bar and the scroll spy. */
export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: { en: 'Overview', kh: 'ទិដ្ឋភាពទូទៅ' }, icon: IconHome, mobile: true },
  { id: 'forecast', label: { en: 'Forecast', kh: 'ការព្យាករណ៍' }, icon: IconCalendar },
  { id: 'map', label: { en: 'Map', kh: 'ផែនទី' }, icon: IconMap, mobile: true },
  { id: 'data', label: { en: 'Data check', kh: 'ពិនិត្យទិន្នន័យ' }, icon: IconShield, mobile: true },
  { id: 'advice', label: { en: 'Advice', kh: 'ដំបូន្មាន' }, icon: IconBulb, mobile: true },
  { id: 'share', label: { en: 'Share alert', kh: 'ចែករំលែក' }, icon: IconSend, mobile: true },
  { id: 'provinces', label: { en: 'Provinces', kh: 'ខេត្ត' }, icon: IconTable },
];
