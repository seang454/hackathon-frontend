import type { Metadata, Viewport } from 'next';
import { Kantumruy_Pro } from 'next/font/google';
import { LanguageProvider } from '@/providers/LanguageProvider';
import './globals.css';

const kantumruy = Kantumruy_Pro({
  variable: '--font-kantumruy',
  subsets: ['khmer', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Weather Forecast Cambodia · ព្យាករណ៍អាកាសធាតុកម្ពុជា',
  description: 'Commune-level weather warnings and advice for Cambodia (prototype with sample data).',
};

export const viewport: Viewport = { themeColor: '#0b2545' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="km">
      <body className={`${kantumruy.variable} font-sans antialiased`}>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
