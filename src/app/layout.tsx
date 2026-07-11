import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const instrument = Instrument_Serif({
  variable: '--font-instrument',
  subsets: ['latin'],
  weight: '400',
});

export const metadata: Metadata = {
  title: {
    default: 'Watchflow',
    template: '%s · Watchflow',
  },
  description:
    'Uma jornada, um episódio de cada vez. Planejador adaptativo pessoal para acompanhar séries com previsões que se recalculam a cada sessão.',
  applicationName: 'Watchflow',
  authors: [{ name: 'Felipe Alírio Baruja' }],
  keywords: ['séries', 'planejador', 'watchlist', 'progresso', 'watchflow'],
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'Watchflow',
    description: 'Uma jornada, um episódio de cada vez.',
    type: 'website',
    locale: 'pt_BR',
  },
  twitter: {
    card: 'summary',
    title: 'Watchflow',
    description: 'Uma jornada, um episódio de cada vez.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Watchflow',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0B0C0E' },
    { media: '(prefers-color-scheme: light)', color: '#F4F1EC' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrument.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-ink text-cream">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
