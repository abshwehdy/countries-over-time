import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import EventDetail from '@/components/public/EventDetail';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PrintMasthead from '@/components/public/PrintMasthead';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicEvent } from '@/lib/data';
import { formatEventDate, formatShortDate, periodFor, sortChronological } from '@/lib/dates';
import { eventPath, periodPath } from '@/lib/slug';
import { eventLd, langAlternates, ldJson, ogImages } from '@/lib/seo';
import { getLang } from '@/lib/lang-server';
import { lp, t } from '@/lib/i18n';

export const dynamic = 'force-dynamic'; // always fresh from the database

// The folder is called [id] for historical reasons: it accepts a readable address (slug)
// and redirects old id addresses to it.
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const lang = await getLang();
  const found = await getPublicEvent((await params).id, lang);
  if (!found) return { title: 'Event not found', robots: { index: false } };
  const { event } = found;
  const title = `${event.title} (${formatEventDate(event)})`;
  const description = event.short_description ?? (lang === 'ar' ? `${event.title}: مادة في ${SITE.name.ar}، الأرشيف الموثّق لتاريخ ${SITE.country.ar} الحديث.` : `${event.title}: an entry in ${SITE.name.en}, a referenced archive of ${SITE.country.enPossessive} modern history.`);
  // A share image made for this event (title, date, category); ?v= changes when the entry is edited,
  // so platforms fetch the new version. Placeholder entries keep the site's general image.
  const shareImage = event.verification_status === 'placeholder'
    ? ogImages(null, event.title)
    : [{ url: `/og/event/${encodeURIComponent(event.slug || event.id)}?v=${Math.floor(Date.parse(event.updated_at) / 1000)}`, width: 1200, height: 630, alt: `${event.title} – ${t(lang).siteName}` }];
  return {
    title,
    description,
    // An entry on the Arabic site whose text is (still partly) English repeats the English page, so search engines are sent there.
    alternates: langAlternates(`/events/${event.slug || event.id}`, lang, lang !== 'ar' || (!!event.translated && !event.en_fields?.length)),
    openGraph: { type: 'article', title, description, url: eventPath(event), modifiedTime: event.updated_at, images: shareImage },
    twitter: { card: 'summary_large_image', title, description, images: shareImage.map((i) => i.url) },
  };
}

export default async function EventPage({ params }: Params) {
  const lang = await getLang();
  const L = t(lang);
  const found = await getPublicEvent((await params).id, lang);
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
          { name: L.crumbTimeline, href: lp(lang, '/') },
          ...(period ? [{ name: period.name, href: periodPath(period) ?? undefined }] : [{ name: L.crumbEvents, href: lp(lang, '/events') }]),
          { name: event.title },
        ]} />
        <div className="mt-6">
          <EventDetail event={event} periods={data.periods} categories={data.categories} headingLevel="h1" showCitation showSuggest />
        </div>

        {(() => {
          // Earlier entries sit on the side where the past is: left in English, also left in Arabic
          // (the Arabic timeline runs right to left, from the present back into the past).
          const earlierCard = before ? (
            <a key="b" href={eventPath(before)} className="rounded-lg border border-line p-4 hover:bg-tint">
              <span className="text-xs text-ink-mute">{L.event.earlier} · {formatShortDate(before)}</span>
              <span className="mt-1 block font-medium text-ink" dir="auto">{before.title}</span>
            </a>
          ) : <span key="b" />;
          const laterCard = after ? (
            <a key="a" href={eventPath(after)} className="rounded-lg border border-line p-4 text-end hover:bg-tint">
              <span className="text-xs text-ink-mute">{lang === 'ar' ? `${L.event.later} · ${formatShortDate(after)}` : `Later · ${formatShortDate(after)} →`}</span>
              <span className="mt-1 block font-medium text-ink" dir="auto">{after.title}</span>
            </a>
          ) : <span key="a" />;
          return (
            <nav aria-label={L.event.neighbours} className="mt-10 grid print:hidden gap-3 border-t border-line pt-6 sm:grid-cols-2">
              {lang === 'ar' ? [laterCard, earlierCard] : [earlierCard, laterCard]}
            </nav>
          );
        })()}
        <p className="mt-6 flex flex-wrap gap-4 text-sm print:hidden">
          <a href={lp(lang, `/?event=${event.slug || event.id}`)} className="text-ink-soft hover:text-ink">{L.event.viewOnTimeline}</a>
          <a href={lp(lang, '/events')} className="text-ink-soft hover:text-ink">{L.event.allEvents}</a>
          {period && periodPath(period) && <a href={periodPath(period)!} className="text-ink-soft hover:text-ink">{L.event.moreFrom(period.name)}</a>}
        </p>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(eventLd(event, data.periods, data.categories)) }} />
    </>
  );
}
