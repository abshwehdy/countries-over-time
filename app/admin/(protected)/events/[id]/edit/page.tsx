import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { fetchReference } from '@/lib/data';
import { getAdminEvent } from '@/lib/admin-data';
import EventForm from '@/components/admin/EventForm';
import ConfirmButton from '@/components/admin/ConfirmButton';
import { deleteEventAndReturn, duplicateEvent } from '@/app/admin/actions';

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { supabase, role } = await requireStaff();
  const { id } = await params;
  const { saved } = await searchParams;
  const [found, { periods, categories }, actors] = await Promise.all([
    getAdminEvent(supabase, id), fetchReference(supabase), supabase.from('actors').select('id,name').order('name'),
  ]);
  if (!found) notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-ink-mute hover:text-ink">← All events</Link>
          <h1 className="font-serif text-3xl font-medium">Edit event</h1>
          {found.event.slug && (
            <p className="mt-1 text-xs text-ink-mute">
              Public address: <a className="underline" href={`/events/${found.event.slug}`} target="_blank" rel="noopener">/events/{found.event.slug}</a>
              {found.event.status !== 'published' && ' (visible once published)'}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/events/${id}`} className="btn-ghost">View</Link>
          <form action={duplicateEvent.bind(null, id)}><button className="btn-ghost">Duplicate</button></form>
          {role === 'admin' && <ConfirmButton action={deleteEventAndReturn.bind(null, id)} label="Delete" confirmLabel="Delete permanently" />}
        </div>
      </div>
      <EventForm key={found.event.updated_at} event={found.event} notes={found.notes} periods={periods} categories={categories} knownActors={actors.data ?? []} saved={saved} />
    </div>
  );
}
