// Simple line icons (24 px grid, currentColor), matching the Icon/* components in Figma.
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 20): SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
  strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
});
const icon = (d: React.ReactNode) => function Icon({ size, ...rest }: P) {
  return <svg {...base(size)} {...rest}>{d}</svg>;
};

export const IconHome = icon(<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>);
export const IconCalendar = icon(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>);
export const IconMap = icon(<><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></>);
export const IconBulb = icon(<><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 00-3.5 10.9V16h7v-2.1A6 6 0 0012 3z" /></>);
export const IconSend = icon(<><path d="M21 3L3 10l7 3 3 7z" /><path d="M10 13l11-10" /></>);
export const IconTable = icon(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16" /></>);
export const IconShield = icon(<><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>);
export const IconBell = icon(<><path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 004 0" /></>);
export const IconSearch = icon(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>);
export const IconPin = icon(<><path d="M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></>);
export const IconChevron = icon(<path d="M6 9l6 6 6-6" />);
export const IconClose = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const IconCopy = icon(<><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3" /></>);
export const IconDrop = icon(<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />);
export const IconUmbrella = icon(<><path d="M22 12a10.06 10.06 0 00-20 0z" /><path d="M12 12v8a2 2 0 004 0" /><path d="M12 2v1" /></>);
export const IconSprout = icon(<><path d="M12 21v-8M12 15C6 15 3 11 3 6c5 0 9 3 9 9ZM12 13c0-6 4-9 9-9 0 5-3 9-9 9Z" /></>);
export const IconWind = icon(<><path d="M3 8h11a3 3 0 10-3-3" /><path d="M3 12h16a3 3 0 11-3 3" /><path d="M3 16h7" /></>);
export const IconThermo = icon(<><path d="M10 14V5a2 2 0 114 0v9a4 4 0 11-4 0z" /><path d="M12 9v7" /></>);
export const IconSun = icon(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const IconCloud = icon(<path d="M7 18h10a4 4 0 00.5-8A6 6 0 006 9.5 4.3 4.3 0 007 18z" />);
export const IconAir = icon(<><circle cx="7" cy="8" r="2" /><circle cx="16" cy="7" r="3" /><circle cx="10" cy="16" r="3" /><circle cx="18" cy="16" r="1.6" /></>);
export const IconUser = icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></>);
export const IconInfo = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>);
export const IconAlert = icon(<><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></>);
export const IconSliders = icon(<><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>);
export const IconChevronRight = icon(<path d="M9 6l6 6-6 6" />);
export const IconOpen = icon(<path d="M8 16L17 7M9.5 7H17v7.5" />);
export const IconCheck = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconSparkles = icon(<><path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7z" /><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" /></>);
export const IconPaperclip = icon(<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />);
export const IconArrowUp = icon(<><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></>);
export const IconPlus = icon(<><path d="M12 5v14" /><path d="M5 12h14" /></>);
export const IconCreditCard = icon(<><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20M6 15h4" /></>);
export const IconChart = icon(<><path d="M3 3v18h18" /><path d="M7 15l4-5 4 3 5-7" /></>);
