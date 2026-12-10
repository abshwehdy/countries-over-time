import type { Metadata } from 'next';
import EventsIndex from '@/components/public/EventsIndex';
import { DemoNotice, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getLocalizedData } from '@/lib/data';
import { collectionLd, langAlternates, ldJson } from '@/lib/seo';
import { sortChronological } from '@/lib/dates';
import { getLang } from '@/lib/lang-server';
import { lp, t } from '@/lib/i18n';

export const dynamic = 'force-dynamic'; // always fresh from the database

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const P = t(lang).pages;
  return { title: P.eventsTitle, description: P.eventsIntro, alternates: langAlternates('/events', lang) };
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const lang = await getLang();
  const L = t(lang);
  const data = await getLocalizedData(lang);
  return (
    <>
      <SiteHeader active="events" />
      <DemoNotice show={data.events.some((e) => e.is_demo)} />
      <main className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <section className="pb-6 pt-8 sm:pt-11">
          <h1 className="font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">{L.pages.eventsTitle}</h1>
          <p className="mt-2.5 text-[16.5px] text-ink-soft">{L.pages.eventsIntro}</p>
        </section>
        <EventsIndex data={data} initialQuery={typeof q === 'string' ? q.slice(0, 120) : ''} />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(collectionLd({
        name: L.pages.eventsTitle, description: L.pages.eventsIntro, lang,
        path: lp(lang, '/events'), events: sortChronological(data.events, 'asc'),
        crumbs: [{ name: L.siteName, path: lp(lang, '/') }, { name: L.crumbEvents, path: lp(lang, '/events') }],
      })) }} />
    </>
  );
}
