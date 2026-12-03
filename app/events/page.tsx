import type { Metadata } from 'next';
import EventsIndex from '@/components/public/EventsIndex';
import { DemoNotice, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getArchiveData } from '@/lib/data';
import { collectionLd, ldJson } from '@/lib/seo';
import { sortChronological } from '@/lib/dates';

export const dynamic = 'force-dynamic'; // always fresh from the database

export const metadata: Metadata = {
  title: 'All events, chronologically',
  description: 'Every published entry in Libya Over Time, grouped by historical period.',
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const data = await getArchiveData();
  return (
    <>
      <SiteHeader active="events" />
      <DemoNotice show={data.events.some((e) => e.is_demo)} />
      <main className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <section className="pb-6 pt-8 sm:pt-11">
          <h1 className="font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">All events, chronologically</h1>
          <p className="mt-2.5 text-[16.5px] text-ink-soft">Every published entry in the archive, grouped by historical period.</p>
        </section>
        <EventsIndex data={data} />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(collectionLd({
        name: 'All events, chronologically', description: 'Every published entry in Libya Over Time, grouped by historical period.',
        path: '/events', events: sortChronological(data.events, 'asc'),
        crumbs: [{ name: 'Libya Over Time', path: '/' }, { name: 'All events', path: '/events' }],
      })) }} />
    </>
  );
}
