import { SITE } from '@/site.config';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import Analytics from '@/components/Analytics';
import { themeInitScript } from '@/components/ThemeToggle';
import { LangProvider } from '@/components/LangProvider';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';

const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const L = t(lang);
  return {
    metadataBase: new URL(site),
    title: { default: L.siteName, template: `%s · ${L.siteName}` },
    description: L.siteDescription,
    openGraph: {
      type: 'website', title: L.siteName, siteName: L.siteName, locale: SITE.locale[lang],
      alternateLocale: [SITE.locale[lang === 'ar' ? 'en' : 'ar']],
      images: [{ url: '/og.png', width: 1200, height: 630, alt: `${SITE.name.en} – an interactive, referenced timeline of ${SITE.country.enPossessive} modern history` }],
    },
    twitter: { card: 'summary_large_image', images: ['/og.png'] },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#141517' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <LangProvider lang={lang}>
          {children}
          <Analytics />
        </LangProvider>
      </body>
    </html>
  );
}
