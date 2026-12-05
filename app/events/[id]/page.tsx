import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import EventDetail from '@/components/public/EventDetail';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PrintMasthead from '@/components/public/PrintMasthead';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicEvent } from '@/lib/data';
import { formatEventDate, formatShortDate, periodFor, sortChronological } from '@/lib/dates';
import { eventPath, periodPath } from '@/lib/slug';
import { eventLd, ldJson, ogImages } from '@/lib/seo';

export const dynamic = 'force-dynamic'; // always fresh from the database

// The folder is called [id] for historical reasons: it accepts a readable address (slug)
// and redirects old id addresses to it.
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const found = await getPublicEvent((await params).id);
  if (!found) return { title: 'Event not found', robots: { index: false } };
  const { event } = found;
  const title = `${event.title} (${formatEventDate(event)})`;
  const description = event.short_description ?? `${event.title}: an entry in Libya Over Time, a referenced archive of Libya's modern history.`;
  // A share image made for this event (title, date, category); ?v= changes when the entry is edited,
  // so platforms fetch the new version. Placeholder entries keep the site's general image.
  const shareImage = event.verification_status === 'placeholder'
    ? ogImages(null, event.title)
    : [{ url: `/og/event/${encodeURIComponent(event.slug || event.id)}?v=${Math.floor(Date.parse(event.updated_at) / 1000)}`, width: 1200, height: 630, alt: `${event.title} – Libya Over Time` }];
  return {
    title,
    description,
    alternates: { canonical: eventPath(event) },
    openGraph: { type: 'article', title, description, url: eventPath(event), modifiedTime: event.updated_at, images: shareImage },
    twitter: { card: 'summary_large_image', title, description, images: shareImage.map((i) => i.url) },
  };
}

export default async function EventPage({ params }: Params) {
  const found = await getPublicEvent((await params).id);
  if (!found) notFound();
  if (found.redirectTo) permanentRedirect(found.redirectTo);
  const { event, data } = found;
  const period = periodFor(event, data.periods);

  // neighbours in time, for reading on
  const chrono = sortChronological(data.events, 'asc');
  const i = chrono.findIndex((e) => e.id === event.id);
  const before = i > 0 ? chrono[i - 1] : null;
  const after = i >= 0 && i < chrono.length - 1 ? chrono[i + 1] : null;

  return (
    <>
      <SiteHeader active="events" />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:p-0">
        <PrintMasthead path={eventPath(event)} />
        <Breadcrumbs items={[
          { name: 'Timeline', href: '/' },
          ...(period ? [{ name: period.name, href: periodPath(period) ?? undefined }] : [{ name: 'All events', href: '/events' }]),
          { name: event.title },
        ]} />
        <div className="mt-6">
          <EventDetail event={event} periods={data.periods} categories={data.categories} headingLevel="h1" showCitation showSuggest />
        </div>

        <nav aria-label="Earlier and later events" className="mt-10 grid print:hidden gap-3 border-t border-line pt-6 sm:grid-cols-2">
          {before ? (
            <a href={eventPath(before)} className="rounded-lg border border-line p-4 hover:bg-tint">
              <span className="text-xs text-ink-mute">← Earlier · {formatShortDate(before)}</span>
              <span className="mt-1 block font-medium text-ink">{before.title}</span>
            </a>
          ) : <span />}
          {after && (
            <a href={eventPath(after)} className="rounded-lg border border-line p-4 text-right hover:bg-tint">
              <span className="text-xs text-ink-mute">Later · {formatShortDate(after)} →</span>
              <span className="mt-1 block font-medium text-ink">{after.title}</span>
            </a>
          )}
        </nav>
        <p className="mt-6 flex flex-wrap gap-4 text-sm print:hidden">
          <a href={`/?event=${event.slug || event.id}`} className="text-ink-soft hover:text-ink">View on the timeline</a>
          <a href="/events" className="text-ink-soft hover:text-ink">All events</a>
          {period && periodPath(period) && <a href={periodPath(period)!} className="text-ink-soft hover:text-ink">More from {period.name}</a>}
        </p>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(eventLd(event, data.periods, data.categories)) }} />
    </>
  );
}
