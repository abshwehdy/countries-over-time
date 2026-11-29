import type { Metadata, Viewport } from 'next';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Libya Over Time', template: '%s · Libya Over Time' },
  description:
    'Explore the modern history of Libya through an interactive timeline documenting the events, people, and turning points that have shaped the country.',
  openGraph: { type: 'website', title: 'Libya Over Time', siteName: 'Libya Over Time' },
};

export const viewport: Viewport = { themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
