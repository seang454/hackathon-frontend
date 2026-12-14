import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { AppStateProvider } from '@/providers/AppStateProvider';
import { DisplayProvider } from '@/providers/DisplayProvider';
import { LanguageProvider } from '@/providers/LanguageProvider';
import { displayBootScript, earlyDataScript } from '@/providers/displayBoot';
import './globals.css';

// Kantumruy Pro (OFL) lives in src/fonts. Nothing is fetched from Google, at build time or in the browser.
const khmer = localFont({
  src: '../fonts/kantumruy-pro-khmer-wght-normal.woff2',
  variable: '--font-khmer',
  weight: '100 700',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+1780-17FF,U+19E0-19FF,U+200C-200D,U+25CC' }],
});
const latin = localFont({
  src: '../fonts/kantumruy-pro-latin-wght-normal.woff2',
  variable: '--font-latin',
  weight: '100 700',
  display: 'swap',
  preload: false, // Khmer is the default language, so its font goes first
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+200E-206F,U+20AC,U+2122,U+2212' }],
});

export const metadata: Metadata = {
  title: 'Weather Forecast Cambodia · ព្យាករណ៍អាកាសធាតុកម្ពុជា',
  description: 'Commune-level weather warnings and advice for Cambodia (prototype with sample data).',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The font variables must sit on <html>: the Tailwind theme reads them at :root.
    <html lang="km" className={`${khmer.variable} ${latin.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: displayBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: earlyDataScript }} />
      </head>
      <body className="font-sans antialiased">
        <DisplayProvider>
          <LanguageProvider>
            <AppStateProvider>{children}</AppStateProvider>
          </LanguageProvider>
        </DisplayProvider>
      </body>
    </html>
  );
}
