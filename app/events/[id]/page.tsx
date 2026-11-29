import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import EventDetail from '@/components/public/EventDetail';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicEvent } from '@/lib/data';
import { formatEventDate } from '@/lib/dates';

export const dynamic = 'force-dynamic'; // always fresh from the database

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const found = await getPublicEvent((await params).id);
  if (!found) return { title: 'Event not found' };
  const { event } = found;
  return {
    title: `${event.title} (${formatEventDate(event)})`,
    description: event.short_description ?? undefined,
    alternates: { canonical: `/events/${event.id}` },
  };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const found = await getPublicEvent((await params).id);
  if (!found) notFound();
  const { event, data } = found;
  return (
    <>
      <SiteHeader active="events" />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex gap-4 text-sm">
        <Link href={`/?event=${event.id}`} className="text-ink-soft hover:text-ink">← View on the timeline</Link>
          <Link href="/events" className="text-ink-soft hover:text-ink">All events</Link>
        </div>
        <div className="mt-6">
          <EventDetail event={event} periods={data.periods} categories={data.categories} headingLevel="h1" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
