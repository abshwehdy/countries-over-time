import type { Metadata, Viewport } from 'next';
import './globals.css';
import Analytics from '@/components/Analytics';
import { themeInitScript } from '@/components/ThemeToggle';

const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Libya Over Time', template: '%s · Libya Over Time' },
  description:
    'Explore the modern history of Libya through an interactive timeline documenting the events, people, and turning points that have shaped the country.',
  openGraph: {
    type: 'website', title: 'Libya Over Time', siteName: 'Libya Over Time', locale: 'en_GB',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: "Libya Over Time – an interactive, referenced timeline of Libya's modern history" }],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#141517' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
