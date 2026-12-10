import Archive from '@/components/public/Archive';
import OnThisDay from '@/components/public/OnThisDay';
import StoryMode from '@/components/public/StoryMode';
import ViewSwitch from '@/components/public/ViewSwitch';
import { buildScrollView } from '@/lib/scroll-view';
import { DemoNotice, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getLocalizedData } from '@/lib/data';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';
import { langAlternates, ldJson, websiteLd } from '@/lib/seo';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { alternates: langAlternates('/', lang) };
}

export const dynamic = 'force-dynamic'; // always fresh from the database

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const lang = await getLang();
  const L = t(lang);
  const data = await getLocalizedData(lang);
  // Two ways to read the archive: Timeline (sideways) or Scroll (newest first, downwards; made for phones).
  const view = (await searchParams).view === 'scroll' ? 'scroll' : 'timeline';

  return (
    <>
      <SiteHeader active="timeline" />
      <DemoNotice show={data.events.some((e) => e.is_demo)} />
      <main id="timeline" className={view === 'scroll' ? '' : 'mx-auto max-w-[1180px] px-4 sm:px-6'}>
        <section className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-7 pt-8 sm:pt-11 ${view === 'scroll' ? 'mx-auto max-w-[1180px] px-4 sm:px-6' : ''}`}>
          <div className="min-w-0">
            <h1 className="font-serif text-[36px] font-medium leading-[1.05] tracking-tight text-ink sm:text-5xl">{L.siteName}</h1>
            <p className="mt-2.5 max-w-[58ch] text-[16.5px] leading-relaxed text-ink-soft">{L.siteDescription}</p>
          </div>
          <ViewSwitch lang={lang} view={view} />
        </section>
        {view === 'scroll' ? (
          <StoryMode lang={lang} {...buildScrollView(data, lang)} />
        ) : (
          <>
            <Archive data={data} />
            <OnThisDay events={data.events} categories={data.categories} />
          </>
        )}
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(websiteLd()) }} />
    </>
  );
}
