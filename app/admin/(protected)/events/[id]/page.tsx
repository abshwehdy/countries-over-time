import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { fetchReference } from '@/lib/data';
import { getAdminEvent } from '@/lib/admin-data';
import EventDetail from '@/components/public/EventDetail';
import { eventPath } from '@/lib/slug';

export default async function ViewEvent({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireStaff();
  const { id } = await params;
  const [found, { periods, categories }] = await Promise.all([getAdminEvent(supabase, id), fetchReference(supabase)]);
  if (!found) notFound();
  const { event, notes } = found;
  return (
    <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <Link href="/admin" className="text-sm text-ink-mute hover:text-ink">← All events</Link>
          <div className="flex gap-2">
            {event.status === 'published' && <a className="btn-ghost" href={eventPath(event)} target="_blank" rel="noopener">Public page ↗</a>}
            <Link className="btn-ghost" href={`/admin/translations/${event.id}`}>Arabic</Link>
            <Link className="btn-primary" href={`/admin/events/${event.id}/edit`}>Edit</Link>
          </div>
        </div>
        <div className="card p-6 sm:p-8">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-mute">Preview · status: {event.status}</p>
          <EventDetail event={event} periods={periods} categories={categories} headingLevel="h1" />
        </div>
      </div>
      <aside className="space-y-4">
        <div className="card p-5">
          <h2 className="eyebrow">Editorial notes</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{notes.notes || '—'}</p>
        </div>
        <div className="card p-5">
          <h2 className="eyebrow">Source information</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{notes.source_notes || '—'}</p>
        </div>
      </aside>
    </div>
  );
}
